
import {
    Card,
    CardActionArea,
    CardContent,
    Typography,
    Box,
    Stack,
} from "@mui/material";

import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import { useNavigate } from "react-router-dom";

const estilosPosicion = {
    1: {
        fondo: "#FFF7E5",
        borde: "#E8BD65",
        insignia: "#E8BD65",
        texto: "#07152F",
    },
    2: {
        fondo: "#F1F4F8",
        borde: "#B8C2CF",
        insignia: "#C5CDD7",
        texto: "#07152F",
    },
    3: {
        fondo: "#FBF0E8",
        borde: "#BC8056",
        insignia: "#BC8056",
        texto: "#FFFFFF",
    },
};

function ParticipanteCard({ participante, posicion, cambioPosicion = null }) {
    const navigate = useNavigate();
    const estilo = estilosPosicion[posicion];

    const irAParticipante = () => {
        navigate(`/participantes/${participante.participante}`);
    };

    return (
        <Card
            elevation={0}
            sx={{
                width: "100%",
                bgcolor: estilo?.fondo ?? "transparent",
                border: "1px solid",
                borderColor: estilo?.borde ?? "transparent",
                borderRadius: "10px",
                boxShadow: "none",
                overflow: "hidden",
            }}
        >
            <CardActionArea
                onClick={irAParticipante}
                aria-label={`Ver perfil de ${participante.nombre}`}
                sx={{
                    "&:hover": {
                        bgcolor: estilo?.fondo ?? "#F3F7FD",
                    },
                    "&:focus-visible": {
                        outline: "3px solid #3478F6",
                        outlineOffset: "-3px",
                    },
                }}
            >
                <CardContent sx={{ p: { xs: 1, sm: 1.5 }, "&:last-child": { pb: { xs: 1, sm: 1.5 } } }}>
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={{ xs: 1, sm: 2 }}
                    >
                        <Box
                            sx={{
                                flexShrink: 0,
                                width: 42,
                                height: 42,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                borderRadius: "10px",
                                bgcolor: estilo?.insignia ?? "#EAF1FF",
                                color: estilo?.texto ?? "#123C82",
                                fontWeight: 800,
                            }}
                        >
                            {posicion <= 3 ? (
                                <EmojiEventsIcon />
                            ) : (
                                <Typography
                                    component="span"
                                    sx={{ fontWeight: 800, color: "inherit" }}
                                >
                                    {posicion}
                                </Typography>
                            )}
                        </Box>

                        <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography
                                sx={{
                                    color: "#07152F",
                                    fontWeight: 800,
                                    fontSize: "0.95rem",
                                    overflowWrap: "anywhere",
                                }}
                            >
                                {participante.nombre}
                            </Typography>

                            <Typography
                                sx={{
                                    mt: 0.25,
                                    color: "#53627A",
                                    fontSize: "0.78rem",
                                }}
                            >
                                {participante.nb_pronosticos ?? 0} porres
                            </Typography>
                        </Box>

                        <Stack
                            direction="row"
                            alignItems="center"
                            spacing={{ xs: 0.5, sm: 1 }}
                        >
                            {cambioPosicion !== null && (
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    spacing={0.25}
                                    aria-label={
                                        cambioPosicion > 0
                                            ? `Ha pujat ${cambioPosicion} posicions`
                                            : cambioPosicion < 0
                                                ? `Ha baixat ${Math.abs(cambioPosicion)} posicions`
                                                : "No ha variat de posició"
                                    }
                                    sx={{
                                        color: cambioPosicion > 0
                                            ? "#2E7D32"
                                            : cambioPosicion < 0
                                                ? "#D32F2F"
                                                : "#6B7280",
                                        fontSize: { xs: "0.75rem", sm: "0.85rem" },
                                        fontWeight: 800,
                                        whiteSpace: "nowrap",
                                    }}
                                >
                                    <Typography
                                        component="span"
                                        sx={{
                                            color: "inherit",
                                            fontSize: "inherit",
                                            fontWeight: "inherit",
                                        }}
                                    >
                                        {Math.abs(cambioPosicion)}
                                    </Typography>
                                    {cambioPosicion > 0 ? (
                                        <ArrowUpwardIcon
                                            aria-hidden="true"
                                            sx={{ fontSize: { xs: 14, sm: 16 } }}
                                        />
                                    ) : cambioPosicion < 0 ? (
                                        <ArrowDownwardIcon
                                            aria-hidden="true"
                                            sx={{ fontSize: { xs: 14, sm: 16 } }}
                                        />
                                    ) : (
                                        <Typography
                                            component="span"
                                            aria-hidden="true"
                                            sx={{
                                                color: "inherit",
                                                fontSize: "inherit",
                                                fontWeight: "inherit",
                                            }}
                                        >
                                            =
                                        </Typography>
                                    )}
                                </Stack>
                            )}
                            <Typography
                                sx={{
                                    color: "#123C82",
                                    fontWeight: 800,
                                    fontSize: { xs: "1rem", sm: "1.15rem" },
                                    lineHeight: 1.2,
                                }}
                            >
                                {participante.puntos ?? 0} pts
                            </Typography>
                        </Stack>

                        <Stack
                            alignItems="flex-end"
                            spacing={0.25}
                            aria-label="Desglose de aciertos"
                        >
                            <Typography
                                component="span"
                                aria-label={`${participante.nb_plenos ?? 0} plenos`}
                                sx={{ color: "var(--color-text-pleno)", fontSize: "0.7rem", fontWeight: 700 }}
                            >
                                {participante.nb_plenos ?? 0} PLENOS
                            </Typography>
                            <Typography
                                component="span"
                                aria-label={`${participante.nb_ddg ?? 0} diferencias de goles`}
                                sx={{ color: "var(--color-text-ddg)", fontSize: "0.7rem", fontWeight: 700 }}
                            >
                                {participante.nb_ddg ?? 0} DDG
                            </Typography>
                            <Typography
                                component="span"
                                aria-label={`${participante.nb_1x2 ?? 0} aciertos 1X2`}
                                sx={{ color: "var(--color-text-1x2)", fontSize: "0.7rem", fontWeight: 700 }}
                            >
                                {participante.nb_1x2 ?? 0} 1X2
                            </Typography>
                        </Stack>
                    </Stack>
                </CardContent>
            </CardActionArea>
        </Card>
    );
}

export default ParticipanteCard;
