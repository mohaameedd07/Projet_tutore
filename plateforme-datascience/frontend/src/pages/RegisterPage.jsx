import { motion } from "framer-motion";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(nom, email, password);
      toast.success("Compte créé");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Échec de l'inscription");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-12 relative overflow-hidden">
      <div className="absolute -top-20 left-1/4 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl animate-aurora" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-aurora" style={{ animationDelay: "6s" }} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-sm glass-strong rounded-3xl p-8 shadow-card relative z-10"
      >
        <div className="text-5xl mb-3">🚀</div>
        <h1 className="text-2xl font-bold text-white mb-1">Créer un compte</h1>
        <p className="text-sm text-gray-400 mb-7">Rejoignez la plateforme</p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Nom complet</label>
            <input value={nom} onChange={(e) => setNom(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1.5">Mot de passe</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} className="input-field" required />
          </div>
          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading ? "Création..." : "S'inscrire"}
          </Button>
        </form>
        <p className="text-sm text-gray-400 mt-6 text-center">
          Déjà un compte ?{" "}
          <Link to="/login" className="text-brand-400 hover:text-brand-300 font-medium">
            Se connecter
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
