import {
    Box,
    CircularProgress,
    Stack,
    Tab,
    Tabs,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from "@mui/material";

import { useEffect, useState } from "react";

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

        getClasificacion(parametros)
            .then((data) => {
                if (activo) {
                    setResultadoClasificacion({
                        clave: claveConsulta,
                        datos: data,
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
    const errorActual = errorClasificacion?.clave === claveConsulta
        ? errorClasificacion.mensaje
        : null;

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
                    <Stack spacing={1.5}>
                        {clasificacion.map((participante, index) => (
                            <ParticipanteCard
                                key={participante.participante}
                                participante={participante}
                                posicion={index + 1}
                            />
                        ))}
                    </Stack>
                )}
            </Box>
        </Box>
    );
}

export default Clasificacion;
