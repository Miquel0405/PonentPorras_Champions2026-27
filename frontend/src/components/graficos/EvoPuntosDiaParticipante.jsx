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

function formatearFecha(fecha) {
    if (fecha === "Inici") {
        return fecha;
    }

    const [year, month, day] = fecha.split("-");
    return `${day}/${month}/${year}`;
}

function EvoPuntosDiaParticipante({ participante = {} }) {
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

    const puntosPorDia = new Map();
    const puntosMediosPorDia = new Map();

    (participante.pronosticos ?? []).forEach((pronostico) => {
        const fecha = pronostico.partido?.fecha;
        const coincidencia = typeof fecha === "string"
            ? fecha.match(/^(\d{4}-\d{2}-\d{2})/)
            : null;

        if (!coincidencia) {
            return;
        }

        const puntos = Number(pronostico.puntos ?? 0);
        puntosPorDia.set(
            coincidencia[1],
            (puntosPorDia.get(coincidencia[1]) ?? 0) +
                (Number.isFinite(puntos) ? puntos : 0)
        );
    });

    const puntosPorPartido = new Map();
    (pronosticosGlobales ?? []).forEach((pronostico) => {
        const partido = pronostico.partido;
        const fecha = partido?.fecha;
        const coincidencia = typeof fecha === "string"
            ? fecha.match(/^(\d{4}-\d{2}-\d{2})/)
            : null;

        if (!coincidencia || partido?.id == null) {
            return;
        }

        const puntos = Number(pronostico.puntos ?? 0);
        const total = puntosPorPartido.get(partido.id) ?? {
            puntos: 0,
            pronosticos: 0,
            fecha: coincidencia[1],
        };
        total.puntos += Number.isFinite(puntos) ? puntos : 0;
        total.pronosticos += 1;
        puntosPorPartido.set(partido.id, total);
    });

    puntosPorPartido.forEach(({ fecha, puntos, pronosticos }) => {
        puntosMediosPorDia.set(
            fecha,
            (puntosMediosPorDia.get(fecha) ?? 0) +
                Math.round(puntos / pronosticos)
        );
    });

    let puntosAcumulados = 0;
    let mediaAcumulada = 0;
    const fechas = new Set([
        ...puntosPorDia.keys(),
        ...puntosMediosPorDia.keys(),
    ]);
    const diesOrdenats = [...fechas]
        .sort((fechaA, fechaB) => fechaA.localeCompare(fechaB))
        .map((fecha) => {
            puntosAcumulados += puntosPorDia.get(fecha) ?? 0;
            mediaAcumulada += puntosMediosPorDia.get(fecha) ?? 0;
            return {
                fecha,
                puntos: puntosAcumulados,
                media: pronosticosGlobales === null ? null : mediaAcumulada,
            };
        });
    const datos = diesOrdenats.length > 0
        ? [{ fecha: "Inici", puntos: 0, media: 0 }, ...diesOrdenats]
        : [];

    return (
        <Box>
            <Typography
                component="h3"
                sx={{ mb: 1, color: "#07152F", fontWeight: 700 }}
            >
                Evolució de punts per dia
            </Typography>
            {datos.length === 0 ? (
                <Typography sx={{ py: 5, color: "#53627A", textAlign: "center" }}>
                    Encara no hi ha dades per representar.
                </Typography>
            ) : (
                <Box
                    role="img"
                    aria-label={`Evolució de punts per dia: ${datos
                        .map(({ fecha, puntos, media }) =>
                            `${formatearFecha(fecha)}: ${puntos} punts acumulats${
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
                                dataKey="fecha"
                                tickFormatter={(fecha) =>
                                    fecha === "Inici"
                                        ? fecha
                                        : fecha.slice(8, 10) + "/" + fecha.slice(5, 7)
                                }
                                minTickGap={20}
                            />
                            <YAxis allowDecimals={false} width={32} />
                            <Tooltip
                                labelFormatter={(fecha) =>
                                    fecha === "Inici"
                                        ? fecha
                                        : `Data: ${formatearFecha(fecha)}`
                                }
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

export default EvoPuntosDiaParticipante;