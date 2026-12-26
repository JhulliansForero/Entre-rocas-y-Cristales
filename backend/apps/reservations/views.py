import secrets
from datetime import date

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import Count, Sum
from django.db.models.functions import ExtractYear, TruncMonth
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, status, viewsets
from rest_framework.fields import DecimalField
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.permissions import IsAdminRole, IsOwnerOrAdmin
from .models import Reservation
from .serializers import ReservationSerializer

User = get_user_model()

_MONTHS_ES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
              'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']


class AdminReservationCreateView(APIView):
    """Creación manual de reserva por el admin (cliente sin cuenta / walk-in)."""
    permission_classes = [IsAuthenticated, IsAdminRole]

    @transaction.atomic
    def post(self, request):
        guest_email = str(request.data.get("guest_email", "")).strip().lower()
        try:
            validate_email(guest_email)
        except DjangoValidationError:
            return Response(
                {"guest_email": "Escribe un email válido para el huésped."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Mismas reglas que una reserva normal: fechas, capacidad y cruces
        serializer = ReservationSerializer(
            data={
                "cabin":          request.data.get("cabin"),
                "check_in":       request.data.get("check_in"),
                "check_out":      request.data.get("check_out"),
                "guests_count":   request.data.get("guests_count", 1),
                "status":         request.data.get("status", Reservation.STATUS_ACTIVE),
                "payment_method": request.data.get("payment_method", ""),
                "notes":          request.data.get("notes", ""),
            },
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)

        extra = {}
        raw_price = request.data.get("total_price")
        if raw_price not in (None, ""):
            extra["total_price"] = DecimalField(
                max_digits=14, decimal_places=2, min_value=0
            ).run_validation(raw_price)

        extra["guest"] = self._get_guest(
            guest_email,
            str(request.data.get("guest_name", "")).strip(),
            str(request.data.get("guest_phone", "")).strip(),
        )
        serializer.save(**extra)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @staticmethod
    def _get_guest(email, name, phone):
        first, _, last = name.partition(" ")
        user = User.objects.filter(email=email).first()
        if user is None:
            # Contraseña aleatoria: el huésped aún no tiene acceso a la cuenta
            return User.objects.create_user(
                email, secrets.token_urlsafe(16),
                first_name=first, last_name=last.strip(), phone=phone,
            )
        if name and not user.first_name:
            user.first_name, user.last_name = first, last.strip()
            user.save(update_fields=["first_name", "last_name"])
        return user


class ReservationViewSet(viewsets.ModelViewSet):
    serializer_class = ReservationSerializer
    filter_backends  = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    search_fields    = [
        "reservation_id", "guest__first_name", "guest__last_name",
        "guest__email", "guest__phone", "cabin__name",
    ]
    filterset_fields = ["status", "cabin"]
    ordering_fields  = ["check_in", "check_out", "created_at", "total_price"]
    ordering         = ["-created_at"]

    # La transacción mantiene bloqueada la cabaña entre la validación y el guardado
    @transaction.atomic
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        return super().update(request, *args, **kwargs)

    def get_queryset(self):
        user = self.request.user
        qs   = Reservation.objects.select_related("guest", "cabin")
        # ?mine=1: «Mis reservas» del perfil, también para un administrador
        if user.is_admin_role and not self.request.query_params.get("mine"):
            return qs.all()
        return qs.filter(guest=user)

    def get_permissions(self):
        if self.action in ["retrieve", "update", "partial_update", "destroy"]:
            return [IsAuthenticated(), IsOwnerOrAdmin()]
        return [IsAuthenticated()]

    def destroy(self, request, *args, **kwargs):
        """Soft-cancel instead of hard delete."""
        reservation = self.get_object()
        if reservation.status != Reservation.STATUS_ACTIVE:
            return Response(
                {"detail": "Solo se pueden cancelar reservas activas."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reservation.status = Reservation.STATUS_CANCELLED
        reservation.save()
        return Response(
            {
                "detail":         "Reserva cancelada correctamente.",
                "reservation_id": reservation.reservation_id,
            },
            status=status.HTTP_200_OK,
        )


class AnalyticsView(APIView):
    """Dashboard de análisis de ventas — solo admin."""
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        # ── Year param ────────────────────────────────────────────────────
        try:
            selected_year = int(request.query_params.get('year', date.today().year))
        except (ValueError, TypeError):
            selected_year = date.today().year

        non_cancelled = Reservation.objects.exclude(status=Reservation.STATUS_CANCELLED)

        # ── Summary (todos los tiempos) ───────────────────────────────────
        agg = non_cancelled.aggregate(
            total_revenue=Sum('total_price'),
            total_bookings=Count('id'),
        )
        total_rev   = float(agg['total_revenue'] or 0)
        total_books = agg['total_bookings'] or 0

        # ── Mensual (año seleccionado) ────────────────────────────────────
        monthly_qs = list(
            non_cancelled
            .filter(check_in__year=selected_year)
            .annotate(month=TruncMonth('check_in'))
            .values('month')
            .annotate(revenue=Sum('total_price'), bookings=Count('id'))
            .order_by('month')
        )
        monthly_map = {
            row['month'].month: {
                'revenue':  float(row['revenue'] or 0),
                'bookings': row['bookings'],
            }
            for row in monthly_qs
        }
        monthly = [
            {
                'month':    m,
                'label':    _MONTHS_ES[m - 1],
                **monthly_map.get(m, {'revenue': 0.0, 'bookings': 0}),
            }
            for m in range(1, 13)
        ]

        # ── Anual (todos los tiempos) ─────────────────────────────────────
        annual_qs = list(
            non_cancelled
            .annotate(yr=ExtractYear('check_in'))
            .values('yr')
            .annotate(revenue=Sum('total_price'), bookings=Count('id'))
            .order_by('yr')
        )
        annual = [
            {
                'year':     row['yr'],
                'label':    str(row['yr']),
                'revenue':  float(row['revenue'] or 0),
                'bookings': row['bookings'],
            }
            for row in annual_qs
        ]
        years_available = sorted({row['yr'] for row in annual_qs} | {selected_year})

        # ── Por cabaña (todos los tiempos) ───────────────────────────────
        cabin_qs = (
            non_cancelled
            .values('cabin__pk', 'cabin__name', 'cabin__accent_color')
            .annotate(revenue=Sum('total_price'), bookings=Count('id'))
            .order_by('-bookings')
        )
        by_cabin = [
            {
                'id':           row['cabin__pk'],
                'name':         row['cabin__name'],
                'accent_color': row['cabin__accent_color'] or '#4a6650',
                'revenue':      float(row['revenue'] or 0),
                'bookings':     row['bookings'],
            }
            for row in cabin_qs
        ]

        return Response({
            'selected_year':   selected_year,
            'years_available': years_available,
            'summary': {
                'total_revenue':      total_rev,
                'total_bookings':     total_books,
                'avg_booking_value':  (total_rev / total_books) if total_books else 0.0,
                'active_bookings':    Reservation.objects.filter(
                    status=Reservation.STATUS_ACTIVE).count(),
                'completed_bookings': Reservation.objects.filter(
                    status=Reservation.STATUS_COMPLETED).count(),
                'cancelled_bookings': Reservation.objects.filter(
                    status=Reservation.STATUS_CANCELLED).count(),
            },
            'monthly':  monthly,
            'annual':   annual,
            'by_cabin': by_cabin,
        })
