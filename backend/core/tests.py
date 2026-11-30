from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import Equipo, Jornada, PartidoReal, Participante, Pronostico
from .serializers import PartidoRealSerializer


class EditarPartidoCompletoTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.equipo_local = Equipo.objects.create(nombre="Local")
        self.equipo_visitante = Equipo.objects.create(nombre="Visitante")
        self.jornada = Jornada.objects.create(
            nombre="Jornada 1",
            orden=1,
            abreviacion="J1",
        )
        self.partido = PartidoReal.objects.create(
            equipo_local=self.equipo_local,
            equipo_visitante=self.equipo_visitante,
            fecha=timezone.now(),
            jornada=self.jornada,
            goles_local=1,
            goles_visitante=0,
        )
        self.participante_actual = Participante.objects.create(nombre="Actual")
        self.participante_borrado = Participante.objects.create(nombre="Borrado")
        self.participante_nuevo = Participante.objects.create(nombre="Nuevo")
        self.pronostico_actual = Pronostico.objects.create(
            partido=self.partido,
            participante=self.participante_actual,
            goles_local=1,
            goles_visitante=0,
        )
        self.pronostico_borrado = Pronostico.objects.create(
            partido=self.partido,
            participante=self.participante_borrado,
            goles_local=0,
            goles_visitante=0,
        )

    def test_actualiza_marcador_y_porras_en_una_solicitud(self):
        response = self.client.post(
            f"/api/partidos/{self.partido.pk}/editar-completo/",
            {
                "goles_local": 2,
                "goles_visitante": 0,
                "pronosticos": [
                    {
                        "participante_id": self.participante_actual.pk,
                        "goles_local": 2,
                        "goles_visitante": 0,
                    },
                    {
                        "participante_id": self.participante_borrado.pk,
                        "goles_local": None,
                        "goles_visitante": None,
                    },
                    {
                        "participante_id": self.participante_nuevo.pk,
                        "goles_local": 0,
                        "goles_visitante": 2,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.partido.refresh_from_db()
        self.pronostico_actual.refresh_from_db()

        self.assertEqual(
            (self.partido.goles_local, self.partido.goles_visitante),
            (2, 0),
        )
        self.assertEqual(
            self.pronostico_actual.estado,
            Pronostico.EstadoPorra.ACIERTO_EXACTO,
        )
        self.assertEqual(self.pronostico_actual.puntos, 3)
        self.assertFalse(
            Pronostico.objects.filter(
                pk=self.pronostico_borrado.pk,
            ).exists()
        )
        self.assertTrue(
            Pronostico.objects.filter(
                partido=self.partido,
                participante=self.participante_nuevo,
                goles_local=0,
                goles_visitante=2,
                estado=Pronostico.EstadoPorra.ERROR,
                puntos=0,
            ).exists()
        )

    def test_rechaza_porra_con_un_solo_gol_sin_actualizar_partido(self):
        response = self.client.post(
            f"/api/partidos/{self.partido.pk}/editar-completo/",
            {
                "goles_local": 3,
                "goles_visitante": 1,
                "pronosticos": [
                    {
                        "participante_id": self.participante_actual.pk,
                        "goles_local": None,
                        "goles_visitante": 1,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.partido.refresh_from_db()
        self.assertEqual(
            (self.partido.goles_local, self.partido.goles_visitante),
            (1, 0),
        )

    def test_crea_y_elimina_porras_de_un_participante_para_un_dia(self):
        url = (
            f"/api/participantes/{self.participante_nuevo.pk}/"
            f"pronosticos-dia/{self.partido.fecha.date().isoformat()}/"
        )
        response = self.client.post(
            url,
            {
                "pronosticos": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": 1,
                        "goles_visitante": 0,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(
            Pronostico.objects.filter(
                partido=self.partido,
                participante=self.participante_nuevo,
                goles_local=1,
                goles_visitante=0,
                puntos=3,
            ).exists()
        )

        response = self.client.post(
            url,
            {
                "pronosticos": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": 0,
                        "goles_visitante": 0,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        pronostico_actualizado = Pronostico.objects.get(
            partido=self.partido,
            participante=self.participante_nuevo,
        )
        self.assertEqual(
            (pronostico_actualizado.goles_local, pronostico_actualizado.goles_visitante),
            (0, 0),
        )
        self.assertEqual(
            pronostico_actualizado.estado,
            Pronostico.EstadoPorra.ERROR,
        )
        self.assertEqual(pronostico_actualizado.puntos, 0)

        response = self.client.post(
            url,
            {
                "pronosticos": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": None,
                        "goles_visitante": None,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(
            Pronostico.objects.filter(
                partido=self.partido,
                participante=self.participante_nuevo,
            ).exists()
        )

    def test_edicion_dia_requiere_todos_los_partidos_de_la_fecha(self):
        segundo_partido = PartidoReal.objects.create(
            equipo_local=self.equipo_visitante,
            equipo_visitante=Equipo.objects.create(nombre="Otro"),
            fecha=self.partido.fecha,
            jornada=self.jornada,
            goles_local=None,
            goles_visitante=None,
        )
        url = (
            f"/api/participantes/{self.participante_actual.pk}/"
            f"pronosticos-dia/{self.partido.fecha.date().isoformat()}/"
        )

        response = self.client.post(
            url,
            {
                "pronosticos": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": 2,
                        "goles_visitante": 1,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.pronostico_actual.refresh_from_db()
        self.assertEqual(self.pronostico_actual.goles_local, 1)
        self.assertFalse(
            Pronostico.objects.filter(
                partido=segundo_partido,
                participante=self.participante_actual,
            ).exists()
        )

    def test_filtros_de_fecha_incluyen_partidos_con_hora(self):
        fecha = self.partido.fecha.date().isoformat()

        partidos_response = self.client.get(
            "/api/partidos/",
            {"fecha": fecha},
        )
        pronosticos_response = self.client.get(
            "/api/pronosticos/",
            {"fecha": fecha},
        )

        self.assertEqual(partidos_response.status_code, 200)
        self.assertEqual(pronosticos_response.status_code, 200)
        self.assertEqual(len(partidos_response.data), 1)
        self.assertEqual(len(pronosticos_response.data), 2)

    def test_jornadas_se_listan_por_orden_y_se_incluyen_en_partidos(self):
        Jornada.objects.create(
            nombre="Jornada 2",
            orden=2,
            abreviacion="J2",
        )

        jornadas_response = self.client.get("/api/jornadas/")
        partido_response = self.client.get(f"/api/partidos/{self.partido.pk}/")

        self.assertEqual(jornadas_response.status_code, 200)
        self.assertEqual(
            [jornada["abreviacion"] for jornada in jornadas_response.data],
            ["J1", "J2"],
        )
        self.assertEqual(partido_response.status_code, 200)
        self.assertEqual(
            partido_response.data["jornada"],
            {
                "id": self.jornada.pk,
                "nombre": "Jornada 1",
                "orden": 1,
                "abreviacion": "J1",
            },
        )

    def test_crear_partido_requiere_jornada(self):
        datos_partido = {
            "equipo_local_id": self.equipo_local.pk,
            "equipo_visitante_id": self.equipo_visitante.pk,
            "fecha": timezone.now().isoformat(),
            "goles_local": None,
            "goles_visitante": None,
        }

        serializer_sin_jornada = PartidoRealSerializer(data=datos_partido)
        self.assertFalse(serializer_sin_jornada.is_valid())
        self.assertIn("jornada_id", serializer_sin_jornada.errors)

        serializer_con_jornada = PartidoRealSerializer(
            data={**datos_partido, "jornada_id": self.jornada.pk}
        )
        self.assertTrue(serializer_con_jornada.is_valid(), serializer_con_jornada.errors)

    def test_clasificacion_filtra_jornada_y_acumula_hasta_ella(self):
        jornada_dos = Jornada.objects.create(
            nombre="Jornada 2",
            orden=2,
            abreviacion="J2",
        )
        partido_jornada_dos = PartidoReal.objects.create(
            equipo_local=self.equipo_local,
            equipo_visitante=self.equipo_visitante,
            fecha=timezone.now(),
            jornada=jornada_dos,
            goles_local=2,
            goles_visitante=0,
        )
        Pronostico.objects.create(
            partido=partido_jornada_dos,
            participante=self.participante_actual,
            goles_local=2,
            goles_visitante=0,
        )
        Pronostico.objects.create(
            partido=partido_jornada_dos,
            participante=self.participante_borrado,
            goles_local=1,
            goles_visitante=0,
        )

        jornada_response = self.client.get(
            "/api/clasificacion/",
            {"jornada": jornada_dos.pk, "modo": "jornada"},
        )
        acumulada_response = self.client.get(
            "/api/clasificacion/",
            {"jornada": jornada_dos.pk, "modo": "acumulado"},
        )

        self.assertEqual(jornada_response.status_code, 200)
        self.assertEqual(acumulada_response.status_code, 200)
        puntos_jornada = {
            entry["participante"]: entry["puntos"]
            for entry in jornada_response.data
        }
        puntos_acumulados = {
            entry["participante"]: entry["puntos"]
            for entry in acumulada_response.data
        }
        self.assertEqual(puntos_jornada[self.participante_actual.pk], 3)
        self.assertEqual(puntos_jornada[self.participante_borrado.pk], 1)
        self.assertEqual(puntos_jornada[self.participante_nuevo.pk], 0)
        self.assertEqual(puntos_acumulados[self.participante_actual.pk], 6)
        self.assertEqual(puntos_acumulados[self.participante_borrado.pk], 1)
        self.assertEqual(puntos_acumulados[self.participante_nuevo.pk], 0)

    def test_clasificacion_rechaza_parametros_incompletos_o_invalidos(self):
        response_sin_modo = self.client.get(
            "/api/clasificacion/",
            {"jornada": self.jornada.pk},
        )
        response_con_modo_invalido = self.client.get(
            "/api/clasificacion/",
            {"jornada": self.jornada.pk, "modo": "global"},
        )
        response_con_jornada_inexistente = self.client.get(
            "/api/clasificacion/",
            {"jornada": 99999, "modo": "jornada"},
        )

        self.assertEqual(response_sin_modo.status_code, 400)
        self.assertEqual(response_con_modo_invalido.status_code, 400)
        self.assertEqual(response_con_jornada_inexistente.status_code, 400)

    def test_actualiza_resultados_del_dia_y_recalcula_porras(self):
        fecha = self.partido.fecha.date().isoformat()
        response = self.client.post(
            f"/api/partidos/dia/{fecha}/resultados/",
            {
                "resultados": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": 2,
                        "goles_visitante": 0,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.partido.refresh_from_db()
        self.pronostico_actual.refresh_from_db()
        self.assertEqual(
            (self.partido.goles_local, self.partido.goles_visitante),
            (2, 0),
        )
        self.assertEqual(
            self.pronostico_actual.estado,
            Pronostico.EstadoPorra.ACIERTO_1X2,
        )
        self.assertEqual(self.pronostico_actual.puntos, 1)

    def test_edicion_de_resultados_rechaza_resultado_incompleto(self):
        fecha = self.partido.fecha.date().isoformat()
        response = self.client.post(
            f"/api/partidos/dia/{fecha}/resultados/",
            {
                "resultados": [
                    {
                        "partido_id": self.partido.pk,
                        "goles_local": 2,
                        "goles_visitante": None,
                    },
                ],
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.partido.refresh_from_db()
        self.assertEqual(
            (self.partido.goles_local, self.partido.goles_visitante),
            (1, 0),
        )
