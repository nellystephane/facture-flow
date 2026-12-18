const mongoose = require('mongoose');
const crypto = require('crypto');

const itemSchema = new mongoose.Schema({
  description: { type: String, required: true },
  quantite: { type: Number, required: true, default: 1 },
  prixUnitaire: { type: Number, required: true, default: 0 },
}, { _id: false });

const quoteSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  client: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  numero: { type: String, required: true },
  objet: { type: String, default: '' },
  dateEmission: { type: Date, default: Date.now },
  dateExpiration: { type: Date },
  items: [itemSchema],
  devise: { type: String, default: 'XOF' },
  tauxChange: { type: Number, default: 1, min: 0 },
  remise: { type: Number, default: 0 },
  tva: { type: Number, default: 0 },
  notes: { type: String, default: '' },
  // Même système de modèles que les factures : le Gratuit reste classique,
  // Pro/Business peuvent choisir un modèle avant l'envoi.
  template: { type: String, enum: ['classique', 'moderne', 'minimal', 'atelier', 'horizon', 'prestige', 'corporate', 'signature', 'noir', 'savane', 'ocean', 'terracotta', 'safran'], default: 'classique' },
  statut: {
    type: String,
    enum: ['brouillon', 'envoye', 'accepte', 'refuse', 'expire'],
    default: 'brouillon'
  },
  // Jeton public : permet au client d'ouvrir le devis et d'y répondre
  // (approuver / demander des infos) sans compte, comme pour les factures.
  publicToken: { type: String, unique: true, sparse: true, index: true },
  publicAccessRevoked: { type: Boolean, default: false },
  dateEnvoi: { type: Date, default: null },
  dateVue: { type: Date, default: null },
  // Message du client quand il demande des précisions avant de se décider.
  demandeInfo: {
    message: { type: String, default: null },
    date: { type: Date, default: null },
  },
  // Facture générée automatiquement à l'acceptation du devis par le client
  // (voir publicController.respondPublicQuote) — en statut brouillon,
  // jamais envoyée automatiquement : l'utilisateur la relit avant envoi.
  invoiceGeneree: { type: mongoose.Schema.Types.ObjectId, ref: 'Invoice', default: null },
  // Trace de l'acceptation en ligne (signature électronique simple) : qui, quand, depuis quelle adresse.
  acceptation: {
    signataire: { type: String, default: '', trim: true },
    date: { type: Date, default: null },
    ip: { type: String, default: '' },
  },
}, { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } });

quoteSchema.virtual('totalHT').get(function () {
  const sousTotal = (this.items || []).reduce((s, i) => s + (i.quantite || 0) * (i.prixUnitaire || 0), 0);
  return sousTotal - (this.remise || 0);
});

quoteSchema.virtual('totalTTC').get(function () {
  return this.totalHT * (1 + (this.tva || 0) / 100);
});

quoteSchema.pre('save', function () {
  if (!this.publicToken) {
    this.publicToken = crypto.randomBytes(20).toString('hex');
  }
});

module.exports = mongoose.model('Quote', quoteSchema);
