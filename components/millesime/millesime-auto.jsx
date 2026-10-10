import { Header } from "./header";
import { Hero } from "./hero";
import { NewVehicles, UsedVehicles } from "./vehicles";
import { Services } from "./services";
import { Reviews } from "./reviews";
import { Contact } from "./contact";
import { Footer } from "./footer";

export default function MillesimeAuto() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <NewVehicles />
        <UsedVehicles />
        <Services />
        <Reviews />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
