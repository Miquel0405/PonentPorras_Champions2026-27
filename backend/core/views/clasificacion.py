from rest_framework import generics
from rest_framework.response import Response

from ..serializers import (
    ClasificacionParametrosSerializer,
    ClasificacionSerializer,
)
from ..services.clasificacion import obtener_clasificacion
from ..permissions import IsAdminOrReadOnly


class ClasificacionView(generics.GenericAPIView):
    serializer_class = ClasificacionSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get(self, request, *args, **kwargs):
        if "jornada" in request.query_params or "modo" in request.query_params:
            parametros = ClasificacionParametrosSerializer(
                data=request.query_params,
            )
            parametros.is_valid(raise_exception=True)
            clasificacion = obtener_clasificacion(
                jornada=parametros.validated_data["jornada"],
                modo=parametros.validated_data["modo"],
            )
        else:
            clasificacion = obtener_clasificacion()

        serializer = self.get_serializer(clasificacion, many=True)

        return Response(serializer.data)
