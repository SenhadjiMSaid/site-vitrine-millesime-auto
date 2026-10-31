import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";

const ImageVehicule = sequelize.define("ImageVehicule", {
  vehiculeId: { type: DataTypes.INTEGER, allowNull: false },
  url: { type: DataTypes.STRING(500), allowNull: false, validate: { notEmpty: true } },
  cloudinaryPublicId: { type: DataTypes.STRING(255), allowNull: true, defaultValue: null },
  texteAlternatif: { type: DataTypes.STRING(255), allowNull: true },
  estPrincipale: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  ordreAffichage: {
    type: DataTypes.SMALLINT.UNSIGNED,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 },
  },
});

export default ImageVehicule;
