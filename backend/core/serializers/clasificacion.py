from rest_framework import serializers

from ..models import Jornada


class ClasificacionParametrosSerializer(serializers.Serializer):
    jornada = serializers.PrimaryKeyRelatedField(
        queryset=Jornada.objects.all(),
    )
    modo = serializers.ChoiceField(choices=("jornada", "acumulado"))


class ClasificacionSerializer(serializers.Serializer):
    participante = serializers.IntegerField()
    nombre = serializers.CharField()
    nb_pronosticos = serializers.IntegerField()

    puntos = serializers.IntegerField()
    nb_plenos = serializers.IntegerField()
    nb_ddg = serializers.IntegerField()
    nb_1x2 = serializers.IntegerField()
    nb_errores = serializers.IntegerField()