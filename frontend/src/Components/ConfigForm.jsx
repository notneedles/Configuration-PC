import React, { Component } from "react";
import pkg from "../../package.json";

class ConfigForm extends Component {
  constructor(props) {
    super(props);

    this.state = {
      component: [],
      componentEdit: [],
      showOther: false,
      showEdit: false,
      product: {},
      products: [],
    };

    this.addComponent = this.addComponent.bind(this);
    this.editComponent = this.editComponent.bind(this);
    this.removeComponent = this.removeComponent.bind(this);
    this.handleSubmit = this.handleSubmit.bind(this);
    this.setArrayInComponentEdit = this.setArrayInComponentEdit.bind(this);
    this.selectedValue = this.selectedValue.bind(this);
  }

  setShowOtherAndResetComponent = (value) => {
    this.setState({ showOther: value });
    this.resetComponent();
  };

  resetComponent = () => {
    this.setState({ component: [] });
  };

  removeComponent = (index) => {
    const newComponent = [...this.state.component];
    if (index > -1) {
      newComponent.splice(index, 1);
    }
    this.setState({ component: newComponent });
  };

  addComponent = (event) => {
    if (event.key === "#") {
      var input = document.getElementById("component");
      if (!input.value.split(",")[1]) {
        return alert("Le composant n'a pas de lien associé.");
      }
      var value = {
        name: input.value.split(",")[0],
        link: input.value.split(",")[1],
      };

      this.setState({ component: [...this.state.component, value] });
      input.value = "";
    }
  };

  //  this.setState({componentEdit: [...this.state.product.component]})

  setArrayInComponentEdit = (array) => {
    if (Array.isArray(array)) {
      this.setState({ componentEdit: [...array] });
    }
  };

  editComponent = (event) => {
    if (event.key === "#") {
      var input = document.getElementById("componentEdit");
      if (!input.value.split(",")[1]) {
        return alert("Le composant n'a pas de lien associé.");
      }
      var value = {
        name: input.value.split(",")[0],
        link: input.value.split(",")[1],
      };

      this.setState({ componentEdit: [...this.state.componentEdit, value] });
      input.value = "";
    }
  };

  removeEditComponent = (index) => {
    const newComponent = [...this.state.componentEdit];
    if (index > -1) {
      newComponent.splice(index, 1);
    }
    this.setState({ componentEdit: newComponent });
  };

  selectedValue(event) {
    event.target.checked
      ? (event.target.value = true)
      : (event.target.value = false);
  }

  handleSubmit = (event) => {
    event.preventDefault();

    const form = event.target;

    var product = {};

    for (let index = 0; index < form.length - 1; index++) {
      const element = form[index];
      if (element.value.length > 0) {
        product[element.name] = element.value;
      }
    }

    product.component = this.state.component;

    const headers = {
      "Content-type": "application/json",
      "x-access-token": this.props.token,
    };

    fetch(`${pkg.api}product`, {
      headers: headers,
      method: "POST",
      body: JSON.stringify(product),
    })
      .then((res) => res.json())
      .then((data) => alert(data.message) + window.location.reload())
      .catch((e) => console.log(e));
  };

  delProduct = (id) => {
    fetch(`${pkg.api}product/${id}`, {
      method: "DELETE",
      headers: {
        "Content-type": "application/json",
        "x-access-token": this.props.token,
      },
    })
      .then((res) => res.json())
      .then((data) => alert(data.message) + window.location.reload())
      .catch((err) => console.log(err));
  };

  editProduct = (event) => {
    event.preventDefault();

    const form = event.target;

    var product = {};

    for (let index = 1; index < form.length - 1; index++) {
      const element = form[index];
      if (element.value.length > 0) {
        product[element.name] = element.value;
      }

      if (element.type === "checkbox") {
        product[element.name] = element.checked;
      }
    }

    product.component = this.state.componentEdit;

    const headers = {
      "Content-type": "application/json",
      "x-access-token": this.props.token,
    };

    fetch(`${pkg.api}product/${this.state.product._id}`, {
      method: "PUT",
      headers: headers,
      body: JSON.stringify(product),
    })
      .then((res) => res.json())
      .then((data) => alert(data.message) + window.location.reload())
      .catch((err) => console.log(err));
  };

  componentDidMount() {
    const controller = new AbortController();
    const signal = controller.signal;
    fetch(pkg.api + "product", {
      signal,
    })
      .then((res) => res.json())
      .then((data) =>
        this.setState({
          products:
            data.products && data.products.length > 0 ? data.products : [],
        })
      )
      .catch((err) => console.log(err));
    return () => controller.abort();
  }

  render() {
    return (
      <>
        <form id="post_pc" onSubmit={this.handleSubmit}>
          <h1 className="title">PC</h1>
          <div className="container-input">
            <input type="text" name="link" placeholder="Lien" />
            <input
              type="text"
              name="type"
              placeholder="Type (Desktop, gaming...)"
              required
            />
            <input type="text" name="name" placeholder="Nom" required />
            <textarea
              type="text"
              name="description"
              placeholder="Description"
              required
            />
            <input
              type="text"
              name="imageURL"
              id="img"
              placeholder="Image (URL)"
              required
            />
            <input
              type="number"
              name="price"
              placeholder="Prix (€)"
              min={1}
              required
            />
            <input
              type="number"
              name="star"
              placeholder="Note sur 5"
              min={1}
              max={5}
              required
            />
            <input
              type="text"
              name="component"
              id="component"
              onKeyUp={this.addComponent}
              placeholder={
                "Composant (appuyer sur '#') à chaque composant et séparer le lien du nom avec une virgule"
              }
            />
            <div className="composant-container">
              {this.state.component.map((item, index) => {
                return (
                  <div className="composant-item" key={index}>
                    <span
                      onClick={() => this.removeComponent(index)}
                      className="close material-symbols-outlined"
                    >
                      close
                    </span>
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.name}
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="container-button">
            {/* <span
              className="action"
              onClick={() => this.setShowOtherAndResetComponent(true)}
            >
              Autre
            </span> */}
            <input type="submit" value="Confirmer" />
          </div>
        </form>

        {this.state.products.length > 0 ? (
          <div className="container-carousel">
            <h1>Produits</h1>
            <div className="container-item">
              {this.state.products.map((p, index) => {
                return (
                  <div className="item" id={p._id} key={index}>
                    <button
                      className="close"
                      onClick={() => this.delProduct(p._id)}
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                    <div className="item-data">
                      <span>
                        <span className="lineName">ID:</span>
                        <span className="value">{p._id}</span>
                      </span>
                      <span>
                        <span className="lineName">Prix:</span>
                        <span className="value">{p.price}€</span>
                      </span>
                      <span>
                        <span className="lineName">Catégorie:</span>
                        <span className="value">{p.type}</span>
                      </span>
                      <span>
                        <span className="lineName">Note:</span>
                        <span className="value">{p.star}/5</span>
                      </span>
                      <span>
                        <span className="lineName">Afficher:</span>
                        <span className="value">
                          {p.selected ? <>&#10003;</> : <>&#10006;</>}
                        </span>
                      </span>
                      <span className="link" onClick={() => alert(p.name)}>
                        <span className="lineName">Nom du produit</span>
                      </span>
                      <span
                        className="link"
                        onClick={() => alert(p.description)}
                      >
                        <span className="lineName">Description du produit</span>
                      </span>
                      <span className="link" onClick={() => alert(p.imageURL)}>
                        <span className="lineName">Lien de l'image</span>
                      </span>
                      <span
                        className="link"
                        onClick={() =>
                          alert(
                            p.link.length > 7 ? p.link : "Il n'y a pas de lien."
                          )
                        }
                      >
                        <span className="lineName">Lien du produit</span>
                      </span>
                    </div>
                    <button
                      className="close"
                      onClick={() => {
                        if (!this.state.showEdit) {
                          this.setState({ showEdit: true, product: p });
                          this.resetComponent();
                          this.setArrayInComponentEdit(p.component);
                        } else {
                          this.setState({ showEdit: false, product: {} });
                        }
                      }}
                    >
                      <span className="material-symbols-outlined">edit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
        {this.state.showEdit && this.state.product ? (
          <>
            <form id="edit_product" onSubmit={this.editProduct}>
              <h1 className="title">Modification d'un produit</h1>
              <div className="container-input">
                <input
                  type="text"
                  name="id"
                  defaultValue={this.state.product._id}
                  readOnly
                />
                <input
                  type="text"
                  name="type"
                  defaultValue={this.state.product.type}
                />
                <input
                  type="text"
                  name="link"
                  placeholder="Lien"
                  defaultValue={
                    this.state.product.link ? this.state.product.link : null
                  }
                />
                <input
                  type="text"
                  name="name"
                  placeholder="Nom"
                  defaultValue={this.state.product.name}
                />
                <textarea
                  type="text"
                  name="description"
                  placeholder="Description"
                  defaultValue={this.state.product.description}
                />
                <input
                  type="text"
                  name="imageURL"
                  placeholder="Image (URL)"
                  defaultValue={this.state.product.imageURL}
                />
                <input
                  type="number"
                  name="price"
                  placeholder="Prix (€)"
                  min={1}
                  defaultValue={this.state.product.price}
                />
                <input
                  type="number"
                  name="star"
                  placeholder="Note sur 5"
                  min={1}
                  max={5}
                  defaultValue={this.state.product.star}
                />
                <input
                  type="text"
                  name="component"
                  id="componentEdit"
                  onKeyUp={this.editComponent}
                  placeholder={
                    "Composant: appuyer sur '#' à chaque composant en séparant le lien du nom avec une virgule"
                  }
                />
                <div className="composant-container">
                  {this.state.componentEdit.map((item, index) => {
                    return (
                      <div className="composant-item" key={index}>
                        <span
                          onClick={() => this.removeEditComponent(index)}
                          className="close material-symbols-outlined"
                        >
                          close
                        </span>
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {item.name}
                        </a>
                      </div>
                    );
                  })}
                </div>
                <div className="container-checkbox">
                  <input
                    type="checkbox"
                    id="selected"
                    name="selected"
                    onClick={this.selectedValue}
                    defaultValue={this.state.product.selected}
                    defaultChecked={this.state.product.selected}
                  />
                  <label htmlFor="selected">Afficher</label>
                </div>
              </div>
              <div className="container-button">
                <span
                  className="action material-symbols-outlined"
                  onClick={() => this.setState({ showEdit: false })}
                >
                  close
                </span>
                <input type="submit" value="Confirmer" />
              </div>
            </form>
          </>
        ) : null}
      </>
    );
  }
}

export default ConfigForm;