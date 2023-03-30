import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../Components/Card.jsx";
// import pkg from "../../package.json";
import { useFetchProducts } from "../Hooks/FetchProducts.jsx"


const Search = () => {
  const { products, loading } = useFetchProducts();
  const [searchValue, setSearchValue] = useState("");
  const scrollContainerRef = useRef(null);

  const star = (starNum) => {
    const rows = [];

    for (let index = 1; index <= 5 - starNum; index++) {
      rows.push(
        <span className="star" key={index}>
          &#9734;
        </span>
      );
    }

    for (let index = 1; index <= starNum; index++) {
      rows.push(
        <span className="star" key={"fill-" + index}>
          &#9733;
        </span>
      );
    }

    return rows;
  };

  const handleChange = (e) => {
    setSearchValue(e.target.value);
  };

  const filterProducts = (items) => {
    if (searchValue === "") {
      return items;
    }

    const filteredItems = items.filter((item) => {
      if (
        item.price === Number(searchValue) ||
        item.name.toLowerCase().includes(String(searchValue).toLowerCase()) ||
        item.type.toLowerCase().includes(String(searchValue).toLowerCase()) ||
        String(item._id) === String(searchValue)
      ) {
        return true;
      } else {
        const hasMatchingComponent = item.component.some((component_item) =>
          component_item.name.toLowerCase().includes(String(searchValue).toLowerCase())
        );
        return hasMatchingComponent;
      }
    });

    return filteredItems;
  };

  const handleScroll = (scrollOffset) => {
    scrollContainerRef.current.scrollLeft += scrollOffset;
  };

  return (
    <div className="search">
      <div className="cards-wrapper">
        {loading ? (
          <h1 id="loading">Chargement...</h1>
        ) : products.length === 0 ? (
          <p className="errNF">
            <strong>Aucun produit n'a été trouvée.</strong>
          </p>
        ) : (
          <div className="content">
            <div className="filter">
              <input
                type="text"
                onChange={handleChange}
                defaultValue={searchValue}
                className="input-search"
                placeholder="Mot clé (prix,nom...)"
              />

              <div id="stars-filter">
                <span className="star" id="star-1">&#9734;</span>
                <span className="star" id="star-2">&#9734;</span>
                <span className="star" id="star-3">&#9734;</span>
                <span className="star" id="star-4">&#9734;</span>
                <span className="star" id="star-5">&#9734;</span>
              </div>

              <div className="paddles">
                <button
                  className="left-paddle paddle"
                  onClick={() => handleScroll(-100)}
                >
                  <span className="material-symbols-outlined">
                    arrow_back_ios
                  </span>
                </button>
                <button
                  className="right-paddle paddle"
                  onClick={() => handleScroll(100)}
                >
                  <span className="material-symbols-outlined">
                    arrow_forward_ios
                  </span>
                </button>
              </div>
            </div>
            <div className="cards" ref={scrollContainerRef}>
              {filterProducts(products).map((card, index) => {
                return (
                  <Card key={index} card={card} star={star} />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;
