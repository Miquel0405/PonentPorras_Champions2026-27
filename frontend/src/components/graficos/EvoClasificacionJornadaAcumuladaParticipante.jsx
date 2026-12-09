import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import {
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { getClasificacion, getJornadas, getPartidos } from "../../api/api";

function EvoClasificacionJornadaAcumuladaParticipante({ participante = {} }) {
    const [estado, setEstado] = useState({
        cargando: true,
        datos: [],
        cantidadParticipantes: 0,
        error: null,
    });

    useEffect(() => {
        let activo = true;
        const cargarDatos = async () => {
            setEstado({
                cargando: true,
                datos: [],
                cantidadParticipantes: 0,
                error: null,
            });

            if (participante.id == null) {
                setEstado({
                    cargando: false,
                    datos: [],
                    cantidadParticipantes: 0,
                    error: "No s'ha pogut carregar la classificació.",
                });
                return;
            }

            try {
                const [jornadas, partidos] = await Promise.all([
                    getJornadas(),
                    getPartidos(),
                ]);
                const jornadasJugadasIds = new Set(
                    partidos
                        .filter(
                            (partido) =>
                                partido.goles_local != null &&
                                partido.goles_visitante != null
                        )
                        .map((partido) => partido.jornada?.id)
                );
                const jornadasJugadas = jornadas
                    .filter((jornada) => jornadasJugadasIds.has(jornada.id))
                    .sort((a, b) => a.orden - b.orden);
                const clasificaciones = await Promise.all(
                    jornadasJugadas.map((jornada) =>
                        getClasificacion({
                            jornada: jornada.id,
                            modo: "acumulado",
                        })
                    )
                );
                const cantidadParticipantes = clasificaciones[0]?.length ?? 0;
                const datos = jornadasJugadas.map((jornada, index) => {
                    const participanteClasificacion =
                        clasificaciones[index].find(
                            (fila) =>
                                String(fila.participante) ===
                                String(participante.id)
                        );

                    if (!participanteClasificacion) {
                        throw new Error(
                            `El participante ${participante.id} no aparece en la clasificación.`
                        );
                    }

                    const posicion = clasificaciones[index].findIndex(
                        (fila) => fila === participanteClasificacion
                    );

                    return {
                        jornada: jornada.abreviacion || jornada.nombre,
                        nombre: jornada.nombre,
                        posicion: posicion + 1,
                        puntos: participanteClasificacion.puntos,
                    };
                });

                if (activo) {
                    setEstado({
                        cargando: false,
                        datos,
                        cantidadParticipantes,
                        error: null,
                    });
                }
            } catch (error) {
                console.error(error);
                if (activo) {
                    setEstado({
                        cargando: false,
                        datos: [],
                        cantidadParticipantes: 0,
                        error: "No s'ha pogut carregar l'evolució de la classificació.",
                    });
                }
            }
        };

        cargarDatos();
        return () => {
            activo = false;
        };
    }, [participante.id]);

    return (
        <Box>
            <Typography
                component="h3"
                sx={{ mb: 1, color: "#07152F", fontWeight: 700 }}
            >
                Posició en la classificació acumulada després de cada jornada
            </Typography>
            {estado.cargando ? (
                <Typography sx={{ py: 5, color: "#53627A", textAlign: "center" }}>
                    Carregant dades...
                </Typography>
            ) : estado.error ? (
                <Typography sx={{ py: 5, color: "#B42318", textAlign: "center" }} role="alert">
                    {estado.error}
                </Typography>
            ) : estado.datos.length === 0 ? (
                <Typography sx={{ py: 5, color: "#53627A", textAlign: "center" }}>
                    Encara no hi ha dades per representar.
                </Typography>
            ) : (
                <Box
                    role="img"
                    aria-label={`Evolució de la posició a la classificació: ${estado.datos
                        .map(({ nombre, posicion, puntos }) =>
                            `${nombre}: posició ${posicion}, ${puntos} punts`
                        )
                        .join(", ")}`}
                >
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart
                            data={estado.datos}
                            margin={{ top: 8, right: 12, bottom: 8, left: 0 }}
                        >
                            <CartesianGrid stroke="#E8EDF4" />
                            <XAxis dataKey="jornada" minTickGap={20} />
                            <YAxis
                                reversed
                                allowDecimals={false}
                                domain={[1, estado.cantidadParticipantes]}
                                ticks={Array.from(
                                    { length: estado.cantidadParticipantes },
                                    (_, index) => index + 1
                                )}
                                width={36}
                            />
                            <Tooltip
                                labelFormatter={(jornada) => jornada}
                                formatter={(value, _name, item) => [
                                    `${value}a · ${item.payload.puntos} punts`,
                                    "Posició",
                                ]}
                            />
                            <Line
                                type="monotone"
                                dataKey="posicion"
                                name="Posició"
                                stroke="#123C82"
                                strokeWidth={2}
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </Box>
            )}
        </Box>
    );
}

export default EvoClasificacionJornadaAcumuladaParticipante;