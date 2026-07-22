"""Génération du rapport PDF d'une expérience (reportlab, pur Python).

Le rapport contient : les métadonnées de l'expérience, les métriques finales,
les courbes d'apprentissage (accuracy / loss par epoch), la matrice de
confusion (le cas échéant) et la liste des modèles produits.
"""
import io
from datetime import datetime

from reportlab.graphics.charts.legends import Legend
from reportlab.graphics.charts.lineplots import LinePlot
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

# Palette cohérente avec l'UI.
_BLUE = colors.HexColor("#3b82f6")
_PURPLE = colors.HexColor("#a855f7")
_DARK = colors.HexColor("#1f2937")


def _curve_drawing(metrics: list, field: str, val_field: str, title: str) -> Drawing | None:
    """Construit un graphique en courbes (train vs validation) pour un champ donné."""
    train = [(m.epoch, m_val) for m in metrics if (m_val := getattr(m, field)) is not None]
    val = [(m.epoch, v) for m in metrics if (v := getattr(m, val_field)) is not None]
    if not train:
        return None

    d = Drawing(440, 200)
    chart = LinePlot()
    chart.x, chart.y, chart.width, chart.height = 40, 30, 360, 140
    series = [train]
    chart.lines[0].strokeColor = _BLUE
    if val:
        series.append(val)
        chart.lines[1].strokeColor = _PURPLE
    chart.data = series
    chart.lines.strokeWidth = 2
    xs = [p[0] for s in series for p in s]
    ys = [p[1] for s in series for p in s]
    chart.xValueAxis.valueMin = min(xs)
    chart.xValueAxis.valueMax = max(xs)
    chart.yValueAxis.valueMin = min(ys + [0])
    chart.yValueAxis.valueMax = max(ys) * 1.1 or 1
    d.add(chart)
    return d


def build_experiment_report(experiment, metrics: list, models: list, dataset_name: str | None) -> bytes:
    """Génère le PDF du rapport d'une expérience et retourne ses octets."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm, topMargin=2 * cm, bottomMargin=2 * cm,
        title=f"Rapport - {experiment.nom}",
    )
    styles = getSampleStyleSheet()
    story = []

    # En-tête.
    story.append(Paragraph(f"Rapport d'expérience : {experiment.nom}", styles["Title"]))
    story.append(Paragraph(
        f"Généré le {datetime.now().strftime('%d/%m/%Y à %H:%M')}", styles["Normal"]))
    story.append(Spacer(1, 0.5 * cm))

    # Métadonnées.
    meta = [
        ["Statut", experiment.status.value],
        ["Dataset", dataset_name or "—"],
        ["Créée le", experiment.created_at.strftime("%d/%m/%Y %H:%M") if experiment.created_at else "—"],
        ["Nombre d'epochs", str(len(metrics))],
        ["Identifiant", experiment.id],
    ]
    meta_table = Table(meta, colWidths=[5 * cm, 11 * cm])
    meta_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), _DARK),
        ("TEXTCOLOR", (0, 0), (0, -1), colors.white),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 0.6 * cm))

    # Métriques finales.
    if metrics:
        last = metrics[-1]
        story.append(Paragraph("Métriques finales", styles["Heading2"]))
        rows = [["Métrique", "Valeur"]]
        for label, value in [
            ("Accuracy", last.accuracy), ("Loss", last.loss),
            ("Val accuracy", last.val_accuracy), ("Val loss", last.val_loss),
        ]:
            if value is not None:
                rows.append([label, f"{value:.4f}"])
        cj = last.custom_json or {}
        for k in ("precision", "recall", "f1", "r2", "mse", "silhouette"):
            if k in cj and isinstance(cj[k], (int, float)):
                rows.append([k, f"{cj[k]:.4f}"])
        ft = Table(rows, colWidths=[8 * cm, 8 * cm])
        ft.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), _BLUE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(ft)
        story.append(Spacer(1, 0.6 * cm))

    # Courbes d'apprentissage.
    acc_curve = _curve_drawing(metrics, "accuracy", "val_accuracy", "Accuracy")
    loss_curve = _curve_drawing(metrics, "loss", "val_loss", "Loss")
    if acc_curve or loss_curve:
        story.append(Paragraph("Courbes d'apprentissage", styles["Heading2"]))
        if acc_curve:
            story.append(Paragraph("Accuracy (bleu) vs Val accuracy (violet)", styles["Normal"]))
            story.append(acc_curve)
        if loss_curve:
            story.append(Paragraph("Loss (bleu) vs Val loss (violet)", styles["Normal"]))
            story.append(loss_curve)
        story.append(Spacer(1, 0.4 * cm))

    # Matrice de confusion.
    cm_data = next((m.custom_json for m in reversed(metrics)
                    if m.custom_json and "confusion_matrix" in m.custom_json), None)
    if cm_data:
        story.append(Paragraph("Matrice de confusion", styles["Heading2"]))
        matrix = cm_data["confusion_matrix"]
        labels = cm_data.get("labels", [str(i) for i in range(len(matrix))])
        header = ["réel \\ prédit"] + labels
        table_rows = [header]
        for i, row in enumerate(matrix):
            table_rows.append([labels[i]] + [str(v) for v in row])
        cm_table = Table(table_rows)
        cm_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), _DARK),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("BACKGROUND", (0, 0), (0, -1), _DARK),
            ("TEXTCOLOR", (0, 0), (0, -1), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("ALIGN", (1, 1), (-1, -1), "CENTER"),
        ]))
        story.append(cm_table)
        story.append(Spacer(1, 0.6 * cm))

    # Modèles produits.
    if models:
        story.append(Paragraph("Modèles générés", styles["Heading2"]))
        mrows = [["Nom", "Version", "Format", "Taille (MB)"]]
        for m in models:
            mrows.append([m.nom, f"v{m.version}", m.format.value, f"{m.taille_mb:.2f}"])
        mt = Table(mrows, colWidths=[7 * cm, 3 * cm, 3 * cm, 3 * cm])
        mt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), _PURPLE),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(mt)

    doc.build(story)
    return buffer.getvalue()
