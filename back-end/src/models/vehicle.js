import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import { normaliserNom } from "./helpers.js";

export const TYPES_VEHICULE = ["NEUF", "OCCASION", "-5ANS", "-3ANS"];
export const TYPES_CARBURANT = ["ESSENCE", "DIESEL", "HYBRIDE", "ELECTRIQUE", "GPL", "AUTRE"];
export const TYPES_BOITE_VITESSE = ["MANUELLE", "AUTOMATIQUE"];
export const STATUTS_COMMERCIAL = ["DISPONIBLE", "RESERVE", "VENDU"];
export const STATUTS_APPROVISIONNEMENT = ["EN_STOCK", "SUR_COMMANDE"];

const Vehicule = sequelize.define("Vehicule", {
  reference: {
    type: DataTypes.STRING(32),
    allowNull: false,
    unique: true,
    validate: { notEmpty: true },
  },
  marque: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { notEmpty: true },
    set(valeur) {
      if (typeof valeur !== "string") return;
      this.setDataValue("marque", normaliserNom(valeur));
    },
  },
  modele: {
    type: DataTypes.STRING(120),
    allowNull: false,
    validate: { notEmpty: true },
    set(valeur) {
      if (typeof valeur !== "string") return;
      this.setDataValue("modele", normaliserNom(valeur));
    },
  },
  typeVehicule: { type: DataTypes.ENUM(...TYPES_VEHICULE), allowNull: false },
  anneeFabrication: {
    type: DataTypes.SMALLINT.UNSIGNED,
    allowNull: false,
    validate: { min: 1900 },
  },
  typeCarburant: { type: DataTypes.ENUM(...TYPES_CARBURANT), allowNull: false },
  typeBoiteVitesse: { type: DataTypes.ENUM(...TYPES_BOITE_VITESSE), allowNull: false },
  kilometrageKm: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 },
  },
  puissanceCh: {
    type: DataTypes.SMALLINT.UNSIGNED,
    allowNull: true,
    validate: { min: 1 },
  },
  couleur: { type: DataTypes.STRING(50), allowNull: true },
  nombrePortes: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: true,
    validate: { isIn: [[2, 3, 4, 5]] },
  },
  nombrePlaces: {
    type: DataTypes.TINYINT.UNSIGNED,
    allowNull: true,
    validate: { min: 1 },
  },
  prixHt: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: { min: 0 },
  },
  prixTtc: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    validate: { min: 0 },
  },
  statutCommercial: {
    type: DataTypes.ENUM(...STATUTS_COMMERCIAL),
    allowNull: false,
    defaultValue: "DISPONIBLE",
  },
  statutApprovisionnement: {
    type: DataTypes.ENUM(...STATUTS_APPROVISIONNEMENT),
    allowNull: false,
    defaultValue: "EN_STOCK",
  },
  estMisEnAvant: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  // ordreMiseEnAvant: {
  //   type: DataTypes.SMALLINT.UNSIGNED,
  //   allowNull: false,
  //   defaultValue: 0,
  //   validate: { min: 0 },
  // },
  description: { type: DataTypes.TEXT, allowNull: true },
});

export default Vehicule;
