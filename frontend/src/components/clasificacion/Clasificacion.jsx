import {
    Alert,
    Button,
    Box,
    CircularProgress,
    Snackbar,
    Stack,
    Tab,
    Tabs,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from "@mui/material";

import { useEffect, useState } from "react";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";

import { getClasificacion, getJornadas, getPartidos } from "../../api/api";
import ParticipanteCard from "../participantes/ParticipanteCard";

function Clasificacion() {
    const [jornadas, setJornadas] = useState([]);
    const [jornadaActiva, setJornadaActiva] = useState("global");
    const [modo, setModo] = useState("acumulado");
    const [resultadoClasificacion, setResultadoClasificacion] = useState(null);
    const [jornadasCargadas, setJornadasCargadas] = useState(false);
    const [errorJornadas, setErrorJornadas] = useState(null);
    const [errorClasificacion, setErrorClasificacion] = useState(null);
    const [notificacionCopia, setNotificacionCopia] = useState(null);

    useEffect(() => {
        let activo = true;

        Promise.all([getJornadas(), getPartidos()])
            .then(([todasLasJornadas, partidos]) => {
                if (!activo) return;

                const jornadasJugadasIds = new Set(
                    partidos
                        .filter(
                            (partido) =>
                                partido.goles_local != null &&
                                partido.goles_visitante != null
                        )
                        .map((partido) => partido.jornada.id)
                );
                const jornadasJugadas = todasLasJornadas
                    .filter((jornada) => jornadasJugadasIds.has(jornada.id))
                    .sort((a, b) => a.orden - b.orden);

                setJornadas(jornadasJugadas);
                setJornadaActiva(
                    jornadasJugadas.length > 0
                        ? String(jornadasJugadas[jornadasJugadas.length - 1].id)
                        : "global"
                );
            })
            .catch((error) => {
                console.error(error);
                if (activo) {
                    setErrorJornadas("No s'han pogut carregar les jornades.");
                }
            })
            .finally(() => {
                if (activo) setJornadasCargadas(true);
            });

        return () => {
            activo = false;
        };
    }, []);

    useEffect(() => {
        if (!jornadasCargadas) return undefined;

        let activo = true;
        const parametros = jornadaActiva === "global"
            ? undefined
            : { jornada: jornadaActiva, modo };
        const claveConsulta = jornadaActiva === "global"
            ? "global"
            : `${jornadaActiva}-${modo}`;
        const indiceJornada = jornadas.findIndex(
            (jornada) => String(jornada.id) === jornadaActiva
        );
        const jornadaAnterior = indiceJornada > 0
            ? jornadas[indiceJornada - 1]
            : null;
        const consultas = [getClasificacion(parametros)];

        if (modo === "acumulado" && jornadaAnterior) {
            consultas.push(
                getClasificacion({
                    jornada: jornadaAnterior.id,
                    modo: "acumulado",
                })
            );
        }

        Promise.all(consultas)
            .then(([data, clasificacionAnterior]) => {
                if (activo) {
                    setResultadoClasificacion({
                        clave: claveConsulta,
                        datos: data,
                        clasificacionAnterior: clasificacionAnterior ?? null,
                    });
                }
            })
            .catch((error) => {
                console.error(error);
                if (activo) {
                    setErrorClasificacion({
                        clave: claveConsulta,
                        mensaje: "No s'ha pogut carregar la classificació.",
                    });
                }
            })

        return () => {
            activo = false;
        };
    }, [jornadaActiva, jornadasCargadas, modo]);

    if (errorJornadas) {
        return (
            <Typography color="error" role="alert">
                {errorJornadas}
            </Typography>
        );
    }

    if (!jornadasCargadas) {
        return (
            <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                <CircularProgress />
            </Box>
        );
    }

    const jornadaSeleccionada = jornadas.find(
        (jornada) => String(jornada.id) === jornadaActiva
    );
    const claveConsulta = jornadaActiva === "global"
        ? "global"
        : `${jornadaActiva}-${modo}`;
    const clasificacion = resultadoClasificacion?.clave === claveConsulta
        ? resultadoClasificacion.datos
        : null;
    const clasificacionAnterior =
        resultadoClasificacion?.clave === claveConsulta
            ? resultadoClasificacion.clasificacionAnterior
            : null;
    const posicionesAnteriores = new Map(
        (clasificacionAnterior ?? []).map((participante, index) => [
            participante.participante,
            index + 1,
        ])
    );
    const mostrarCambiosPosicion =
        modo === "acumulado" &&
        jornadaActiva !== "global" &&
        clasificacionAnterior !== null;
    const errorActual = errorClasificacion?.clave === claveConsulta
        ? errorClasificacion.mensaje
        : null;

    const copiarClasificacion = async () => {
        const filas = clasificacion.map((participante, index) => {
            let variacion = null;
            if (
                modo === "acumulado" &&
                mostrarCambiosPosicion &&
                posicionesAnteriores.has(participante.participante)
            ) {
                const cambioPosicion =
                    posicionesAnteriores.get(participante.participante) -
                    (index + 1);
                const indicador = cambioPosicion > 0
                    ? "⬆️"
                    : cambioPosicion < 0
                        ? "⬇️"
                        : "=";
                variacion = `_[${Math.abs(cambioPosicion)}${indicador}]_`;
            }

            return {
                encabezado: `*${index + 1} ${participante.nombre}*   ${participante.puntos ?? 0} pts`,
                estadisticas: `${participante.nb_plenos ?? 0}✅ | ${participante.nb_ddg ?? 0}☑️ | ${participante.nb_1x2 ?? 0}✔️ | ${participante.nb_errores ?? 0}❌`,
                variacion,
            };
        });
        const anchoEstadisticas = Math.max(
            ...filas.map(({ estadisticas }) => estadisticas.length)
        );
        const texto = filas
            .map(({ encabezado, estadisticas, variacion }) => {
                const linea =
                    `${encabezado}\n   ` +
                    `_(${estadisticas.padEnd(anchoEstadisticas)})_`;

                if (variacion !== null) {
                    return `${linea}   ${variacion}`;
                }

                return linea;
            })
            .join("\n");
        const titulo = jornadaSeleccionada
            ? modo === "acumulado"
                ? `Classificació acumulada post jornada ${jornadaSeleccionada.abreviacion}`
                : `Classificació jornada ${jornadaSeleccionada.abreviacion}`
            : "Classificació acumulada";

        try {
            await navigator.clipboard.writeText(`${titulo}\n\n${texto}`);
            setNotificacionCopia({
                tipo: "success",
                mensaje: "Classificació copiada al portapapers.",
            });
        } catch (error) {
            console.error(error);
            setNotificacionCopia({
                tipo: "error",
                mensaje: "No s'ha pogut copiar la classificació.",
            });
        }
    };

    return (
        <Box>
            <Tabs
                value={jornadaActiva}
                onChange={(_, value) => setJornadaActiva(value)}
                aria-label="Classificació per jornada"
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                sx={{
                    mb: 2,
                    minHeight: 56,
                    "& .MuiTabs-indicator": {
                        height: 3,
                        bgcolor: "#E8BD65",
                    },
                    "& .MuiTab-root": {
                        minHeight: 56,
                        color: "#53627A",
                        fontSize: { xs: "0.8rem", sm: "0.95rem" },
                        fontWeight: 700,
                        textTransform: "none",
                        "&.Mui-selected": {
                            color: "#07152F",
                        },
                        "&:hover": {
                            bgcolor: "#F3F6FC",
                        },
                    },
                }}
            >
                <Tab
                    id="clasificacion-tab-global"
                    aria-controls="clasificacion-panel"
                    value="global"
                    label="Global"
                />
                {jornadas.map((jornada) => (
                    <Tab
                        key={jornada.id}
                        id={`clasificacion-tab-${jornada.id}`}
                        aria-controls="clasificacion-panel"
                        value={String(jornada.id)}
                        label={jornada.abreviacion}
                    />
                ))}
            </Tabs>

            {jornadaSeleccionada && (
                <Box
                    sx={{
                        mb: 2,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 1.5,
                    }}
                >
                    <Typography
                        component="h2"
                        sx={{ color: "#07152F", fontWeight: 700 }}
                    >
                        {jornadaSeleccionada.nombre}
                    </Typography>
                    <ToggleButtonGroup
                        size="small"
                        exclusive
                        value={modo}
                        onChange={(_, nuevoModo) => {
                            if (nuevoModo) setModo(nuevoModo);
                        }}
                        aria-label="Mode de classificació"
                        sx={{
                            "& .MuiToggleButton-root": {
                                px: 1.5,
                                color: "#53627A",
                                borderColor: "#D5DDEA",
                                textTransform: "none",
                                fontWeight: 700,
                                "&.Mui-selected": {
                                    color: "#FFFFFF",
                                    bgcolor: "#123C82",
                                    "&:hover": { bgcolor: "#07152F" },
                                },
                            },
                        }}
                    >
                        <ToggleButton value="acumulado">
                            Acumulada
                        </ToggleButton>
                        <ToggleButton value="jornada">
                            Jornada
                        </ToggleButton>
                    </ToggleButtonGroup>
                </Box>
            )}

            <Box
                role="tabpanel"
                id="clasificacion-panel"
                aria-labelledby={`clasificacion-tab-${jornadaActiva}`}
            >
                {errorActual ? (
                    <Typography color="error" role="alert">
                        {errorActual}
                    </Typography>
                ) : clasificacion === null ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 5 }}>
                        <CircularProgress />
                    </Box>
                ) : clasificacion.length === 0 ? (
                    <Typography color="text.secondary">
                        Encara no hi ha participants en aquesta porra.
                    </Typography>
                ) : (
                    <>
                        <Box
                            sx={{
                                display: "flex",
                                justifyContent: "flex-end",
                                mb: 1,
                            }}
                        >
                            <Button
                                onClick={copiarClasificacion}
                                startIcon={<ContentCopyIcon />}
                                variant="outlined"
                                size="small"
                            >
                                Copiar
                            </Button>
                        </Box>
                        <Stack spacing={1.5}>
                            {clasificacion.map((participante, index) => (
                                <ParticipanteCard
                                    key={participante.participante}
                                    participante={participante}
                                    posicion={index + 1}
                                    cambioPosicion={
                                        mostrarCambiosPosicion
                                            ? posicionesAnteriores.has(
                                                participante.participante
                                            )
                                                ? posicionesAnteriores.get(
                                                    participante.participante
                                                ) - (index + 1)
                                                : null
                                            : null
                                    }
                                />
                            ))}
                        </Stack>
                    </>
                )}
            </Box>
            <Snackbar
                open={notificacionCopia !== null}
                autoHideDuration={4000}
                onClose={() => setNotificacionCopia(null)}
            >
                {notificacionCopia && (
                    <Alert
                        onClose={() => setNotificacionCopia(null)}
                        severity={notificacionCopia.tipo}
                        variant="filled"
                        sx={{ width: "100%" }}
                    >
                        {notificacionCopia.mensaje}
                    </Alert>
                )}
            </Snackbar>
        </Box>
    );
}

export default Clasificacion;
