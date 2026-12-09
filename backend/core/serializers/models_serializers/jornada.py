from rest_framework import serializers

from ...models import Jornada


class JornadaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Jornada
        fields = ["id", "nombre", "orden", "abreviacion"]
        read_only_fields = ["id"]
