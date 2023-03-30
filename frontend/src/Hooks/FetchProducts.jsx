import { useState, useEffect } from "react";
import pkg from "../../package.json";

export function useFetchProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    fetch(pkg.apiURL + "product", { signal })
    .then((res) => res.json())
    .then((data) => {
      setProducts(data.success ? data.products : []);
      setLoading(false);
    })
    .catch((err) => console.log(err));

    return () => controller.abort();
  }, []);

  return { products, loading };
}