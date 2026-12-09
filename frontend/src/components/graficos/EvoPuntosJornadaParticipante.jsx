import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import {
    CartesianGrid,
    Legend,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { getPronosticos } from "../../api/api";

function obtenerFecha(fecha) {
    return typeof fecha === "string" ? fecha.match(/^(\d{4}-\d{2}-\d{2})/)?.[1] : null;
}

function EvoPuntosJornadaParticipante({ participante = {} }) {
    const [pronosticosGlobales, setPronosticosGlobales] = useState(null);
    const [errorMedia, setErrorMedia] = useState(false);

    useEffect(() => {
        let activo = true;

        getPronosticos()
            .then((pronosticos) => {
                if (!Array.isArray(pronosticos)) {
                    throw new Error("La respuesta de pronósticos no es válida.");
                }
                if (activo) {
                    setPronosticosGlobales(pronosticos);
                }
            })
            .catch((error) => {
                console.error(error);
                if (activo) {
                    setErrorMedia(true);
                }
            });

        return () => {
            activo = false;
        };
    }, []);

    const datosPorJornada = new Map();
    const obtenerDatosJornada = (pronostico) => {
        const partido = pronostico.partido;
        const jornada = partido?.jornada;
        const nombreJornada = jornada?.nombre || "Sin jornada";
        const claveJornada = jornada?.id ?? nombreJornada;

        if (!datosPorJornada.has(claveJornada)) {
            datosPorJornada.set(claveJornada, {
                jornada: jornada?.abreviacion || nombreJornada,
                nombre: nombreJornada,
                orden: jornada?.orden ?? Number.MAX_SAFE_INTEGER,
                fecha: obtenerFecha(partido?.fecha),
                puntosParticipante: 0,
                puntosMedios: 0,
            });
        }

        const estadisticas = datosPorJornada.get(claveJornada);
        const fecha = obtenerFecha(partido?.fecha);
        if (fecha && (!estadisticas.fecha || fecha < estadisticas.fecha)) {
            estadisticas.fecha = fecha;
        }
        return estadisticas;
    };

    (participante.pronosticos ?? []).forEach((pronostico) => {
        const estadisticas = obtenerDatosJornada(pronostico);
        const puntos = Number(pronostico.puntos ?? 0);
        estadisticas.puntosParticipante += Number.isFinite(puntos) ? puntos : 0;
    });

    const puntosPorPartido = new Map();
    (pronosticosGlobales ?? []).forEach((pronostico) => {
        const partido = pronostico.partido;
        if (partido?.id == null) {
            return;
        }

        const estadisticas = obtenerDatosJornada(pronostico);
        const puntos = Number(pronostico.puntos ?? 0);
        const total = puntosPorPartido.get(partido.id) ?? {
            puntos: 0,
            pronosticos: 0,
            estadisticas,
        };
        total.puntos += Number.isFinite(puntos) ? puntos : 0;
        total.pronosticos += 1;
        puntosPorPartido.set(partido.id, total);
    });

    puntosPorPartido.forEach(({ puntos, pronosticos, estadisticas }) => {
        estadisticas.puntosMedios += Math.round(puntos / pronosticos);
    });

    const jornadasOrdenadas = [...datosPorJornada.values()].sort(
        (a, b) =>
            a.orden - b.orden ||
            (a.fecha ?? "9999-12-31").localeCompare(b.fecha ?? "9999-12-31")
    );
    let puntosAcumulados = 0;
    let mediaAcumulada = 0;
    const jornadasConAcumulados = jornadasOrdenadas.map((jornada) => {
        puntosAcumulados += jornada.puntosParticipante;
        mediaAcumulada += jornada.puntosMedios;
        return {
            ...jornada,
            puntos: puntosAcumulados,
            media: pronosticosGlobales === null ? null : mediaAcumulada,
        };
    });
    const datos = jornadasConAcumulados.length > 0
        ? [{
            jornada: "Inici",
            nombre: "Inici",
            puntos: 0,
            media: 0,
        }, ...jornadasConAcumulados]
        : [];

    return (
        <Box>
            <Typography
                component="h3"
                sx={{ mb: 1, color: "#07152F", fontWeight: 700 }}
            >
                Evolució de punts per jornada
            </Typography>
            {datos.length === 0 ? (
                <Typography sx={{ py: 5, color: "#53627A", textAlign: "center" }}>
                    Encara no hi ha dades per representar.
                </Typography>
            ) : (
                <Box
                    role="img"
                    aria-label={`Evolució de punts per jornada: ${datos
                        .map(({ nombre, puntos, media }) =>
                            `${nombre}: ${puntos} punts acumulats${
                                media === null ? "" : `, mitjana ${media}`
                            }`
                        )
                        .join(", ")}`}
                >
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart
                            data={datos}
                            margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
                        >
                            <CartesianGrid stroke="#E8EDF4" />
                            <XAxis
                                dataKey="jornada"
                                minTickGap={20}
                            />
                            <YAxis allowDecimals={false} width={32} />
                            <Tooltip
                                labelFormatter={(jornada) => jornada}
                                formatter={(value, name) => [
                                    `${Number(value).toFixed(0)} punts`,
                                    name,
                                ]}
                            />
                            <Legend />
                            <Line
                                type="monotone"
                                dataKey="puntos"
                                name="Participant"
                                stroke="#123C82"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                            />
                            <Line
                                type="monotone"
                                dataKey="media"
                                name="Tendència/mitjana"
                                stroke="#D89B22"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </Box>
            )}
            {errorMedia && (
                <Typography sx={{ mt: 1, color: "#B42318" }} role="alert">
                    No s'ha pogut carregar la mitjana de tots els participants.
                </Typography>
            )}
        </Box>
    );
}

export default EvoPuntosJornadaParticipante;