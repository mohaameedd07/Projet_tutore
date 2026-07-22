import { motion } from "framer-motion";
import Card from "../components/ui/Card";
import { fadeUp, stagger } from "../components/ui/motion";

const CIAN = [
  {
    code: "C",
    label: "Confidentialité",
    icon: "🔒",
    color: "from-brand-600 to-indigo-600",
    impl: [
      "Mots de passe hachés avec bcrypt (jamais stockés en clair)",
      "Tokens JWT en mémoire uniquement (jamais en localStorage)",
      "Scripts ML exécutés dans des conteneurs isolés sans accès réseau",
      "Datasets cloisonnés par utilisateur (quota disque + validation propriétaire)",
      "Clés API chiffrées côté serveur (hf_api_key, vectordb_api_key)",
      "CORS restreint à l'origine du frontend uniquement",
      "Stockage local — aucune donnée ne quitte l'intranet (souveraineté totale)",
    ],
  },
  {
    code: "I",
    label: "Intégrité",
    icon: "🛡️",
    color: "from-emerald-600 to-green-600",
    impl: [
      "Validation stricte des uploads (type MIME + extension + taille max)",
      "Protection path traversal sur tous les chemins de fichiers",
      "Anti zip-slip sur les archives extraites",
      "Schémas Pydantic v2 sur tous les endpoints (validation entrée/sortie)",
      "Transactions SQLAlchemy avec rollback automatique en cas d'erreur",
      "Versioning des modèles (v1→v2→v3) — l'historique est immuable",
      "Scripts exécutés en sous-processus isolé — le serveur n'est pas modifiable",
    ],
  },
  {
    code: "A",
    label: "Authenticité",
    icon: "🪪",
    color: "from-purple-600 to-violet-600",
    impl: [
      "Authentification JWT (access token 15 min + refresh token 7 jours)",
      "Algorithme HS256 avec clé secrète longue",
      "Vérification du Bearer token sur chaque route protégée",
      "Contrôle de rôle (etudiant / admin) par dépendance FastAPI",
      "Rate-limiting anti brute-force : 10 tentatives/min sur /login et /register",
      "Compte admin provisionné à l'initialisation (nom + email + hash bcrypt)",
    ],
  },
  {
    code: "N",
    label: "Non-répudiation",
    icon: "📋",
    color: "from-amber-600 to-orange-600",
    impl: [
      "Audit logs : journal horodaté de toutes les actions (import, expérience, modèle)",
      "Logs d'exécution persistés sur disque (fichier .log par expérience)",
      "Métadonnées tracées en base : who, what, when pour chaque ressource",
      "Export PDF des rapports d'expérience (archivé dans storage/exports/)",
      "Historique des versions de modèles (experiment_id, user_id, date)",
    ],
  },
];

export default function SecurityPage() {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-extrabold text-white">Sécurité — Modèle CIAN</h1>
        <p className="text-gray-400 text-sm mt-1">
          Garanties de sécurité implémentées dans la plateforme ESP DataHub.
        </p>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-5">
        {CIAN.map((c) => (
          <motion.div key={c.code} variants={fadeUp}>
            <Card className="p-5 h-full">
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r ${c.color} text-white font-bold text-sm mb-3`}>
                <span>{c.icon}</span>
                <span>{c.code} — {c.label}</span>
              </div>
              <ul className="space-y-1.5">
                {c.impl.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-200">
                    <span className="text-emerald-400 mt-0.5 flex-shrink-0">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div variants={fadeUp}>
        <Card className="p-5">
          <h2 className="text-white font-semibold mb-3">🏗️ Architecture de sécurité</h2>
          <div className="grid sm:grid-cols-3 gap-4 text-sm text-center">
            {[
              { l: "Couche transport", v: "HTTPS/WSS (en prod)", icon: "🌐" },
              { l: "Couche application", v: "JWT + RBAC", icon: "🔐" },
              { l: "Couche données", v: "bcrypt + isolation", icon: "🗃️" },
            ].map((x) => (
              <div key={x.l} className="bg-black/20 rounded-xl p-4">
                <div className="text-2xl mb-1">{x.icon}</div>
                <div className="text-white font-medium">{x.v}</div>
                <div className="text-xs text-gray-500">{x.l}</div>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>
    </motion.div>
  );
}
