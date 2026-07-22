import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

// Courbe d'apprentissage : accuracy/val_accuracy ou loss/val_loss par epoch.
export default function LearningCurve({ metrics, field = "accuracy", title }) {
  const labels = metrics.map((m) => `E${m.epoch}`);
  const valField = field === "accuracy" ? "val_accuracy" : "val_loss";

  const data = {
    labels,
    datasets: [
      {
        label: field,
        data: metrics.map((m) => m[field]),
        borderColor: "#3b82f6",
        backgroundColor: "#3b82f6",
        tension: 0.3,
      },
      {
        label: valField,
        data: metrics.map((m) => m[valField]),
        borderColor: "#a855f7",
        backgroundColor: "#a855f7",
        tension: 0.3,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: { labels: { color: "#cbd5e1" } },
      title: { display: !!title, text: title, color: "#e2e8f0" },
    },
    scales: {
      x: { ticks: { color: "#94a3b8" }, grid: { color: "#1f2937" } },
      y: { ticks: { color: "#94a3b8" }, grid: { color: "#1f2937" } },
    },
  };

  return <Line data={data} options={options} />;
}
