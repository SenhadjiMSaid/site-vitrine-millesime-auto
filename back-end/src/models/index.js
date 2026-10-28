import Vehicule from "./vehicle.js";
import ImageVehicule from "./vehicle-image.js";

Vehicule.hasMany(ImageVehicule, {
  foreignKey: "vehiculeId",
  as: "images",
  onDelete: "CASCADE",
  onUpdate: "CASCADE",
});

ImageVehicule.belongsTo(Vehicule, {
  foreignKey: "vehiculeId",
  as: "vehicule",
});

export { Vehicule, ImageVehicule };
