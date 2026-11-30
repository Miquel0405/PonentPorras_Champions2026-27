from django.db import models


class Jornada(models.Model):
    nombre = models.CharField(max_length=100, unique=True)
    orden = models.PositiveIntegerField(unique=True)
    abreviacion = models.CharField(max_length=20, unique=True)

    class Meta:
        ordering = ["orden"]

    def __str__(self):
        return self.nombre
