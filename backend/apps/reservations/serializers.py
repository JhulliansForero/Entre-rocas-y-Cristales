from datetime import date

from rest_framework import serializers

from apps.cabins.models import Cabin
from apps.cabins.serializers import CabinListSerializer
from apps.users.serializers import ProfileSerializer
from .models import Reservation
from .pricing import calc_total


class ReservationSerializer(serializers.ModelSerializer):
    guest_detail = ProfileSerializer(source="guest", read_only=True)
    cabin_detail = CabinListSerializer(source="cabin", read_only=True)
    guest_name   = serializers.SerializerMethodField()
    cabin_name   = serializers.CharField(source="cabin.name", read_only=True)
    nights       = serializers.ReadOnlyField()

    # Solo el administrador puede tocar estos campos
    ADMIN_FIELDS = ("status", "payment_method")

    class Meta:
        model  = Reservation
        fields = [
            "id", "reservation_id",
            "guest", "guest_name", "guest_detail",
            "cabin", "cabin_name", "cabin_detail",
            "check_in", "check_out", "nights",
            "guests_count", "total_price", "status", "notes",
            "payment_method",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "reservation_id", "guest",
            "total_price", "created_at", "updated_at",
        ]
        extra_kwargs = {"guests_count": {"min_value": 1}}

    def _is_admin(self):
        request = self.context.get("request")
        return bool(request and getattr(request.user, "is_admin_role", False))

    def get_fields(self):
        fields = super().get_fields()
        if not self._is_admin():
            for name in self.ADMIN_FIELDS:
                fields[name].read_only = True
        return fields

    def get_guest_name(self, obj):
        return obj.guest.get_full_name() or obj.guest.email

    def validate_check_in(self, value):
        unchanged = self.instance and self.instance.check_in == value
        # El admin sí puede registrar estancias pasadas
        if value < date.today() and not unchanged and not self._is_admin():
            raise serializers.ValidationError(
                "La fecha de entrada no puede ser en el pasado."
            )
        return value

    def validate(self, data):
        instance = self.instance

        def current(field, default=None):
            return data.get(field, getattr(instance, field, default))

        if instance and instance.status != Reservation.STATUS_ACTIVE and not self._is_admin():
            raise serializers.ValidationError(
                {"detail": "Esta reserva ya no se puede modificar."}
            )

        check_in  = current("check_in")
        check_out = current("check_out")
        guests    = current("guests_count")
        status    = current("status", Reservation.STATUS_ACTIVE)

        # Bloquea la cabaña hasta terminar la transacción (ver ReservationViewSet):
        # dos personas no pueden reservar las mismas fechas a la vez.
        cabin = Cabin.objects.select_for_update().get(pk=current("cabin").pk)

        if check_out <= check_in:
            raise serializers.ValidationError(
                {"check_out": "La fecha de salida debe ser posterior a la de entrada."}
            )

        if guests > cabin.capacity:
            raise serializers.ValidationError(
                {"guests_count": f"Capacidad máxima: {cabin.capacity} huéspedes."}
            )

        cabin_changed = instance is None or instance.cabin_id != cabin.pk
        if cabin_changed and not cabin.is_available and not self._is_admin():
            raise serializers.ValidationError(
                {"cabin": "Este alojamiento no está recibiendo reservas por ahora."}
            )

        if status == Reservation.STATUS_ACTIVE:
            overlap = Reservation.objects.filter(
                cabin=cabin,
                status=Reservation.STATUS_ACTIVE,
                check_in__lt=check_out,
                check_out__gt=check_in,
            )
            if instance:
                overlap = overlap.exclude(pk=instance.pk)
            if overlap.exists():
                raise serializers.ValidationError(
                    {"check_in": "El alojamiento no está disponible en esas fechas."}
                )

        # Recalcular solo si cambió algo que afecta el precio: así no se pisa
        # un valor negociado por el admin al editar notas o estado.
        priced = ("check_in", "check_out", "guests_count")
        if cabin_changed or any(current(f) != getattr(instance, f) for f in priced):
            data["total_price"] = calc_total(cabin, (check_out - check_in).days, guests)

        return data

    def create(self, validated_data):
        validated_data.setdefault("guest", self.context["request"].user)
        return super().create(validated_data)
