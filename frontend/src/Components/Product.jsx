import React, { Component } from "react";
import pkg from "../../package.json";
import withRouter from "./withRouter";

class Product extends Component {
  constructor(props) {
    super(props);

    this.state = {
      object: null,
      isRendered: false,
      isParams: false,
    };

    this.getProduct = this.getProduct.bind(this);
  }

  getProduct = (id) => {
    fetch(`${pkg.api}product/${id}`)
      .then((res) => res.json())
      .then((data) => {
        this.setState({ object: data.success ? data.product : null });
      })
      .catch((err) => console.log(err));
  };

  componentDidMount() {
    this.setState({ isRendered: this.props.isRendered });

    var id = this.props.id;
    if (!id) {
      id = this.props.params.id;
      this.setState({ isRendered: true, isParams: true });
    }
    this.getProduct(id);
  }

  star = (starNum) => {    
    const rows = [];

    for (let index = 1; index <= starNum; index++) {
      rows.push(<span className="star" key={'fill-'+index}>&#9733;</span>);
    }

    for (let index = 1; index <= 5 - starNum; index++) {
      rows.push(<span className="star" key={index}>&#9734;</span>);
    }

    return rows;
  };

  render() {
    return (
      <>
        {this.state.object && this.state.isRendered ? (
          <div className="card-wrapper">
            <div className="card-large">
              <div className="imgBx">
                <h1 className="rating title">
                  {this.star(this.state.object.star)}
                </h1>
                <img
                  src={this.state.object.imageURL}
                  alt=""
                />
              </div>
              <div className="details">
                <div className="content">
                  <h2>
                    {this.state.object.name}
                    <br />
                    <span>{this.state.object.type}</span>
                  </h2>
                  <p className="description">{this.state.object.description}</p>
                  <p className="product-composants">
                    <span>Composants :</span>
                    <div className="composants">
                      {this.state.object.component.map((c, i) => {
                        return (
                          <a
                            href={c.link}
                            id={`component-${i}`}
                            target="_blank"
                            rel="noreferrer"
                            key={i}
                          >
                            {c.name}
                          </a>
                        );
                      })}
                    </div>
                  </p>
                  <h3 className="price">
                    {this.state.object.price.toLocaleString("fr-FR")} €
                  </h3>
                  <button>Voir</button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  }
}

export default withRouter(Product);
