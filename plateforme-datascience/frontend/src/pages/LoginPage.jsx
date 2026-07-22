import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@espp.local");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Connexion réussie");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Échec de la connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 overflow-hidden">
      {/* Panneau gauche : présentation animée */}
      <div className="relative hidden lg:flex flex-col justify-center px-14 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600/30 via-indigo-700/20 to-purple-700/30" />
        <div className="absolute -top-20 -left-20 w-96 h-96 bg-brand-500/30 rounded-full blur-3xl animate-aurora" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-500/30 rounded-full blur-3xl animate-aurora" style={{ animationDelay: "5s" }} />
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10"
        >
          <motion.div
            animate={{ y: [0, -12, 0] }}
            transition={{ repeat: Infinity, duration: 6 }}
            className="text-7xl mb-6"
          >
            🧠
          </motion.div>
          <h1 className="text-5xl font-extrabold gradient-text leading-tight">DataLab</h1>
          <p className="text-gray-300 mt-4 text-lg max-w-md">
            Votre plateforme collaborative de Data Science. Importez, entraînez, visualisez et
            partagez vos modèles — en toute autonomie.
          </p>
          <div className="flex gap-3 mt-8 flex-wrap">
            {["Datasets", "ML / DL", "Notebooks", "Temps réel"].map((t, i) => (
              <motion.span
                key={t}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="px-4 py-1.5 rounded-full glass text-sm text-gray-200"
              >
                {t}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Panneau droit : formulaire */}
      <div className="flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm glass-strong rounded-3xl p-8 shadow-card"
        >
          <h2 className="text-2xl font-bold text-white mb-1">Bon retour 👋</h2>
          <p className="text-sm text-gray-400 mb-7">Connectez-vous à votre espace</p>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1.5">Mot de passe</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" required />
            </div>
            <Button type="submit" disabled={loading} className="w-full" size="lg">
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
          <p className="text-sm text-gray-400 mt-6 text-center">
            Pas de compte ?{" "}
            <Link to="/register" className="text-brand-400 hover:text-brand-300 font-medium">
              S'inscrire
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
