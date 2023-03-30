import { Link } from "react-router-dom";

export default function Card(card, star) {
    star = card.star
    card = card.card

    if (!card || !star) {
        return <div>Erreur, contact@configuration-pc.com</div>
    } else {
        return (
            <div className="card">
                <div className="imgBx">
                    <img src={card.imageURL} alt={card.name} />
                </div>
                <div className="content">
                    <div className="title">
                        <span className="price">
                            {card.price.toLocaleString("fr-FR")}€
                        </span>
                        <span className="rating">{star(card.star)}</span>
                    </div>
                    <div className="detail">
                        <p className="desc">
                            {card.component.map((c, i) => {
                                return i < card.component.length - 1 ? (
                                    <span key={i}>{c.name + ", "}</span>
                                ) : (
                                    <span key={i}>{c.name}</span>
                                );
                            })}
                        </p>
                    </div>
                    <div className="button">
                        <Link to={`/item/${card._id}`}>VOIR PLUS</Link>
                    </div>
                </div>
            </div>
        )
    }
}