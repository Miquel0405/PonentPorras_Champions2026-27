from django.db.models import Count, Q, Sum

from ..models import Participante, Pronostico


def obtener_clasificacion(jornada=None, modo=None):
    filtro_pronosticos = None
    if jornada is not None:
        if modo == "jornada":
            filtro_pronosticos = Q(
                pronosticos__partido__jornada_id=jornada.pk,
            )
        elif modo == "acumulado":
            filtro_pronosticos = Q(
                pronosticos__partido__jornada__orden__lte=jornada.orden,
            )

    def filtro_estado(estado):
        filtro = Q(pronosticos__estado=estado)
        if filtro_pronosticos is not None:
            filtro &= filtro_pronosticos
        return filtro

    participantes = (
        Participante.objects
        .annotate(
            total_puntos=Sum(
                "pronosticos__puntos",
                filter=filtro_pronosticos,
                default=0,
            ),
            nb_pronosticos=Count(
                "pronosticos",
                filter=filtro_pronosticos,
            ),
            nb_plenos=Count(
                "pronosticos",
                filter=filtro_estado(
                    Pronostico.EstadoPorra.ACIERTO_EXACTO,
                ),
            ),
            nb_ddg=Count(
                "pronosticos",
                filter=filtro_estado(
                    Pronostico.EstadoPorra.DIFERENCIA_GOLES,
                ),
            ),
            nb_1x2=Count(
                "pronosticos",
                filter=filtro_estado(
                    Pronostico.EstadoPorra.ACIERTO_1X2,
                ),
            ),
            nb_errores=Count(
                "pronosticos",
                filter=filtro_estado(Pronostico.EstadoPorra.ERROR),
            ),
        )
        .order_by(
            "-total_puntos",
            "-nb_plenos",
            "-nb_ddg",
            "-nb_1x2",
            "nombre",
        )
    )

    return [
        {
            "participante": participante.id,
            "nombre": participante.nombre,
            "puntos": participante.total_puntos or 0,
            "nb_pronosticos": participante.nb_pronosticos,
            "nb_plenos": participante.nb_plenos,
            "nb_ddg": participante.nb_ddg,
            "nb_1x2": participante.nb_1x2,
            "nb_errores": participante.nb_errores,
        }
        for participante in participantes
    ]