import type { Barber } from '../types/index';
import SafeImage from './SafeImage';
import './BarberCard.css';

interface BarberProps {
  barber: Barber;
  onBook: () => void;
}

const BarberCard: React.FC<BarberProps> = ({ barber, onBook }) => {
  return (
    <div className="barber-card">
      <div className="barber-image-container">
        <SafeImage src={barber.image} alt={barber.name} className="barber-image" />
        <div className="barber-overlay">
          <button className="book-barber-btn" onClick={onBook}>
            Reservar con {barber.name.split(' ')[0]}
          </button>
        </div>
      </div>

      <div className="barber-info">
        <h3 className="barber-name">{barber.name}</h3>
        {barber.rating != null && barber.reviewCount ? (
          <p className="barber-rating" aria-label={`${barber.rating} de 5 estrellas, ${barber.reviewCount} reseñas`}>
            <span className="barber-rating-star">★</span> {barber.rating.toFixed(1)}
            <span className="barber-rating-count"> ({barber.reviewCount})</span>
          </p>
        ) : null}
        <p className="barber-bio">{barber.bio}</p>
        
        {barber.specialties && barber.specialties.length > 0 && (
          <div className="barber-specialties">
            {barber.specialties.map((spec, idx) => (
              <span key={idx} className="specialty-badge">
                {typeof spec === 'string' ? spec : spec.name}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BarberCard;
