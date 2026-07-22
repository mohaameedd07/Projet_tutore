// Matrice de confusion rendue en tableau coloré.
export default function ConfusionMatrix({ matrix, labels }) {
  if (!matrix || matrix.length === 0) return null;
  const max = Math.max(...matrix.flat(), 1);
  const lbls = labels || matrix.map((_, i) => `C${i}`);

  return (
    <div className="overflow-x-auto">
      <table className="text-xs border-collapse">
        <thead>
          <tr>
            <th className="p-2 text-gray-400">réel \ prédit</th>
            {lbls.map((l) => (
              <th key={l} className="p-2 text-gray-300">{l}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              <td className="p-2 text-gray-300 font-medium">{lbls[i]}</td>
              {row.map((val, j) => {
                const intensity = val / max;
                return (
                  <td
                    key={j}
                    className="p-2 text-center text-white border border-gray-800"
                    style={{ backgroundColor: `rgba(59,130,246,${0.15 + intensity * 0.7})` }}
                  >
                    {val}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
