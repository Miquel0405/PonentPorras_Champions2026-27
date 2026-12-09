import { Box, Paper, Typography } from "@mui/material";
import DistribResultadosParticipante from "../graficos/DistribResultadosParticipante";
import DistribPuntosParticipante from "../graficos/DistribPuntosParticipante";
import EvoPuntosDiaParticipante from "../graficos/EvoPuntosDiaParticipante";
import EvoPuntosJornadaParticipante from "../graficos/EvoPuntosJornadaParticipante";
import EvoClasificacionJornadaParticipante from "../graficos/EvoClasificacionJornadaParticipante";
import EvoClasificacionJornadaAcumuladaParticipante from "../graficos/EvoClasificacionJornadaAcumuladaParticipante";
function ParticipanteGraphs({ participante }) {
    const gruposGraficos = [
        {
            id: "distribucio-circular",
            title: "Distribució circular",
            charts: [
                <DistribResultadosParticipante
                    key="resultats"
                    participante={participante}
                />,
                <DistribPuntosParticipante
                    key="punts"
                    participante={participante}
                />,
            ],
        },
        {
            id: "evolucio",
            title: "Gràfics de evolució al llarg del temps",
            charts: [
                <EvoPuntosDiaParticipante
                    key="evolucio-dies"
                    participante={participante}
                />,
                <EvoPuntosJornadaParticipante
                    key="evolucio-jornades"
                    participante={participante}
                />,
                <EvoClasificacionJornadaAcumuladaParticipante
                    key="evolucio-classificacio-acumulada"
                    participante={participante}
                />,
                <EvoClasificacionJornadaParticipante
                    key="evolucio-classificacio"
                    participante={participante}
                />,
            ],
        },
        // {
        //     id: "barres",
        //     title: "Gràfics de barres",
        //     chart: <PuntosPorPartido pronosticos={pronosticos} />,
        // },
    ];

    return (
        <Box sx={{ display: "grid", gap: 3 }}>
            {gruposGraficos.map((grupo) => (
                <Box component="section" key={grupo.id}>
                    <Typography
                        component="h2"
                        sx={{
                            mb: 1.5,
                            color: "#07152F",
                            fontSize: "1.1rem",
                            fontWeight: 800,
                        }}
                    >
                        {grupo.title}
                    </Typography>
                    <Box
                        sx={{
                            display: "grid",
                            gridTemplateColumns: {
                                xs: "minmax(0, 1fr)",
                                md: "repeat(2, minmax(0, 1fr))",
                            },
                            gap: 2,
                        }}
                    >
                        {grupo.charts.map((chart) => (
                            <Paper
                                key={chart.key}
                                elevation={0}
                                sx={{
                                    minWidth: 0,
                                    p: { xs: 1.5, sm: 2 },
                                    border: "1px solid #E1E7F0",
                                    borderRadius: "10px",
                                }}
                            >
                                {chart}
                            </Paper>
                        ))}
                    </Box>
                </Box>
            ))}
        </Box>
    );
}

export default ParticipanteGraphs;
