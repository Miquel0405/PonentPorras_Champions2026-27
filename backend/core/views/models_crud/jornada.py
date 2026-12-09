from rest_framework import generics

from ...models import Jornada
from ...permissions import IsAdminOrReadOnly
from ...serializers import JornadaSerializer


class JornadaListCreateView(generics.ListCreateAPIView):
    queryset = Jornada.objects.all()
    serializer_class = JornadaSerializer
    permission_classes = [IsAdminOrReadOnly]


class JornadaDetailView(generics.RetrieveUpdateAPIView):
    queryset = Jornada.objects.all()
    serializer_class = JornadaSerializer
    permission_classes = [IsAdminOrReadOnly]
