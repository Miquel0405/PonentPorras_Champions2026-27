from django.db import migrations, models
import django.db.models.deletion


def crear_jornadas_desde_fases(apps, schema_editor):
    Jornada = apps.get_model("core", "Jornada")
    PartidoReal = apps.get_model("core", "PartidoReal")
    db_alias = schema_editor.connection.alias

    primera_fecha_por_jornada = {}
    for _, fecha, fase in (
        PartidoReal.objects.using(db_alias)
        .order_by("fecha", "pk")
        .values_list("pk", "fecha", "fase")
        .iterator()
    ):
        nombre = fase.strip() if fase else ""
        if nombre:
            primera_fecha_por_jornada.setdefault(nombre, fecha)

    nombres = sorted(
        primera_fecha_por_jornada,
        key=lambda nombre: (primera_fecha_por_jornada[nombre], nombre.casefold()),
    )
    jornadas_por_nombre = {}
    for orden, nombre in enumerate(nombres, start=1):
        jornadas_por_nombre[nombre] = Jornada.objects.using(db_alias).create(
            nombre=nombre,
            orden=orden,
            abreviacion=f"J{orden}",
        )

    siguiente_orden = len(nombres) + 1
    nombre_sin_jornada = "Sin jornada"
    jornada_sin_datos = jornadas_por_nombre.get(nombre_sin_jornada)
    if jornada_sin_datos is None:
        jornada_sin_datos = Jornada.objects.using(db_alias).create(
            nombre=nombre_sin_jornada,
            orden=siguiente_orden,
            abreviacion=f"J{siguiente_orden}",
        )
        jornadas_por_nombre[nombre_sin_jornada] = jornada_sin_datos

    jornadas_por_id = {
        nombre: jornada.pk
        for nombre, jornada in jornadas_por_nombre.items()
    }
    partidos_actualizados = []
    for partido in (
        PartidoReal.objects.using(db_alias)
        .only("pk", "fase")
        .iterator()
    ):
        nombre = partido.fase.strip() if partido.fase else ""
        jornada_id = jornadas_por_id.get(nombre, jornada_sin_datos.pk)
        partidos_actualizados.append(
            PartidoReal(pk=partido.pk, jornada_id=jornada_id)
        )

    if partidos_actualizados:
        PartidoReal.objects.using(db_alias).bulk_update(
            partidos_actualizados,
            ["jornada"],
            batch_size=500,
        )


def restaurar_fases_desde_jornadas(apps, schema_editor):
    PartidoReal = apps.get_model("core", "PartidoReal")
    db_alias = schema_editor.connection.alias
    partidos_actualizados = []
    for partido in (
        PartidoReal.objects.using(db_alias)
        .select_related("jornada")
        .only("pk", "jornada__nombre")
        .iterator()
    ):
        partidos_actualizados.append(
            PartidoReal(pk=partido.pk, fase=partido.jornada.nombre)
        )

    if partidos_actualizados:
        PartidoReal.objects.using(db_alias).bulk_update(
            partidos_actualizados,
            ["fase"],
            batch_size=500,
        )


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0014_palmares"),
    ]

    operations = [
        migrations.CreateModel(
            name="Jornada",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("nombre", models.CharField(max_length=100, unique=True)),
                ("orden", models.PositiveIntegerField(unique=True)),
                ("abreviacion", models.CharField(max_length=20, unique=True)),
            ],
            options={"ordering": ["orden"]},
        ),
        migrations.AddField(
            model_name="partidoreal",
            name="jornada",
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="partidos",
                to="core.jornada",
            ),
        ),
        migrations.RunPython(
            crear_jornadas_desde_fases,
            restaurar_fases_desde_jornadas,
        ),
        migrations.AlterField(
            model_name="partidoreal",
            name="jornada",
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name="partidos",
                to="core.jornada",
            ),
        ),
        migrations.RemoveField(
            model_name="partidoreal",
            name="fase",
        ),
    ]
