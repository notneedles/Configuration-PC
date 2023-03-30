import React from "react";
import pkg from "../../package.json";

const Legal = () => {
  document.title = `Légal - ${pkg.nameMaj}`;

  return (
    <div className="legal">
      <form>
        <h1 className="title">Contact</h1>
        <div className="container-input">
          <input
            type="email"
            name="email"
            defaultValue={"contact@configuration-pc.com"}
            readOnly
          />
        </div>
      </form>
      <form>
        <h1 className="title">Hébergeur</h1>
        <div className="container-input">
          <input type="text" name="host" defaultValue={"o2switch"} readOnly />
          <input
            type="text"
            name="socialreason"
            defaultValue={"SAS"}
            readOnly
          />
          <input
            type="text"
            name="address"
            defaultValue={
              "Chem. des Pardiaux, 63000 Clermont-Ferrand, France"
            }
            readOnly
          />
          <input
            type="text"
            name="contact"
            defaultValue={"+33 04 44 44 60 40"}
            readOnly
          />
        </div>
      </form>
    </div>
  );
};

export default Legal;
