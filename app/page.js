"use client";
import { useState, useEffect, useRef } from "react";

export default function LuxeStay() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState({ adults: 2, children: 0 });
  const [showGuestDropdown, setShowGuestDropdown] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [hotels, setHotels] = useState([]);
  const [error, setError] = useState(null);

  const [maxBudget, setMaxBudget] = useState(1000000);
  const [absoluteMaxBudget, setAbsoluteMaxBudget] = useState(1000000);
  const [sortBy, setSortBy] = useState("default");

  const [selectedHotel, setSelectedHotel] = useState(null);
  const [hotelDetails, setHotelDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const suggestionRef = useRef(null);

  const fetchHotelDetails = async (hotel) => {
    if (!hotel.propertyToken) {
      alert("Detailed information is not available for this property.");
      return;
    }
    setSelectedHotel(hotel);
    setLoadingDetails(true);
    setHotelDetails(null);
    try {
      const response = await fetch(`/api/hotel-details?q=${encodeURIComponent(query)}&property_token=${encodeURIComponent(hotel.propertyToken)}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests.adults}`);
      const data = await response.json();
      if (data.details) {
        setHotelDetails(data.details);
      } else if (data.error) {
        console.error("Error fetching details:", data.error);
      }
    } catch (err) {
      console.error("Failed to fetch hotel details", err);
    } finally {
      setLoadingDetails(false);
    }
  };

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (suggestionRef.current && !suggestionRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch autocomplete suggestions
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (query.length > 2) {
        try {
          const res = await fetch(`/api/autocomplete?q=${encodeURIComponent(query)}`);
          const data = await res.json();
          setSuggestions(data.suggestions || []);
        } catch (e) {
          console.error(e);
        }
      } else {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query || !checkIn || !checkOut) {
      setError("Please fill in destination and dates.");
      return;
    }
    setError(null);
    setLoading(true);
    setHotels([]);

    try {
      const res = await fetch(`/api/hotels?q=${encodeURIComponent(query)}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${guests.adults}`);
      const data = await res.json();
      
      if (data.error) {
        setError(data.error);
      } else {
        setHotels(data.hotels);
        if (data.hotels && data.hotels.length > 0) {
          const prices = data.hotels.map(h => h.rawPrice).filter(p => typeof p === 'number' && !isNaN(p));
          const maxP = prices.length > 0 ? Math.max(...prices) : 1000000;
          setAbsoluteMaxBudget(maxP);
          setMaxBudget(maxP);
        }
      }
    } catch (err) {
      setError("Failed to fetch hotels. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const sortedAndFilteredHotels = hotels
    .filter(h => {
      if (!h.rawPrice) return true;
      return h.rawPrice <= maxBudget;
    })
    .sort((a, b) => {
      if (sortBy === 'cheapest') {
        const pA = a.rawPrice || 9999999;
        const pB = b.rawPrice || 9999999;
        return pA - pB;
      }
      if (sortBy === 'value') {
        if (a.isBestValue && !b.isBestValue) return -1;
        if (!a.isBestValue && b.isBestValue) return 1;
      }
      return 0; // default
    });

  return (
    <main style={{ minHeight: '100vh', position: 'relative' }}>
      {/* Background Image Layer */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          backgroundImage: 'url(/bg.png)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          zIndex: -2
        }}
      />
      {/* Overlay to ensure text readability */}
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '100vh',
          background: 'linear-gradient(to bottom, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.9) 100%)',
          zIndex: -1
        }}
      />

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 20px' }}>
        
        {/* Header Section */}
        <header className="animate-fade-in-up" style={{ textAlign: 'center', marginTop: '60px', marginBottom: '80px' }}>
          <h1 style={{ fontSize: '4.5rem', fontWeight: 600, color: '#FFFFFF', letterSpacing: '-0.02em', textShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
            Discover <span style={{ color: 'var(--accent-gold)' }}>Extraordinary</span>
          </h1>
          <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', marginTop: '16px', fontWeight: 300 }}>
            Curated ultra-luxury stays and exclusive resorts around the globe.
          </p>
        </header>

        {/* Search Widget */}
        <div className="glass-panel animate-fade-in-up delay-100" style={{ padding: '24px', position: 'relative', zIndex: 10 }}>
          <form onSubmit={handleSearch} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', alignItems: 'end' }}>
            
            {/* Destination Input */}
            <div style={{ position: 'relative' }} ref={suggestionRef}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px' }}>Destination</label>
              <input 
                type="text" 
                placeholder="Where to?" 
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                style={{
                  width: '100%',
                  padding: '16px 0',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(255,255,255,0.2)',
                  color: '#fff',
                  fontSize: '1.2rem',
                  outline: 'none',
                  transition: 'border-color 0.3s ease'
                }}
              />
              {/* Autocomplete Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: 'rgba(20,20,20,0.95)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '0 0 12px 12px',
                  overflow: 'hidden',
                  zIndex: 20,
                  marginTop: '4px',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                }}>
                  {suggestions.map((s, i) => (
                    <div 
                      key={i}
                      onClick={() => {
                        setQuery(s);
                        setShowSuggestions(false);
                      }}
                      style={{
                        padding: '12px 20px',
                        cursor: 'pointer',
                        borderBottom: '1px solid rgba(255,255,255,0.05)',
                        transition: 'background 0.2s',
                        color: 'rgba(255,255,255,0.8)'
                      }}
                      onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                      onMouseOut={(e) => e.target.style.background = 'transparent'}
                    >
                      {s}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Check-in */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px' }}>Check In</label>
              <input 
                type="date" 
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 0',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(255,255,255,0.2)',
                  color: '#fff',
                  fontSize: '1.1rem',
                  outline: 'none',
                  colorScheme: 'dark'
                }}
              />
            </div>

            {/* Check-out */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px' }}>Check Out</label>
              <input 
                type="date" 
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                style={{
                  width: '100%',
                  padding: '16px 0',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: '1px solid rgba(255,255,255,0.2)',
                  color: '#fff',
                  fontSize: '1.1rem',
                  outline: 'none',
                  colorScheme: 'dark'
                }}
              />
            </div>

            {/* Guests */}
            <div className="passenger-dropdown-wrapper">
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--accent-gold)', textTransform: 'uppercase', letterSpacing: '1px' }}>Guests</label>
              <button 
                type="button" 
                className="passenger-input-btn"
                onClick={() => setShowGuestDropdown(!showGuestDropdown)}
              >
                {guests.adults + guests.children} Guest{guests.adults + guests.children !== 1 ? 's' : ''}
              </button>

              {showGuestDropdown && (
                <div className="glass-panel" style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '10px',
                  padding: '1.5rem',
                  minWidth: '280px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.25rem',
                  zIndex: 50
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: 'white' }}>Adults</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <button 
                        type="button" 
                        onClick={() => setGuests({...guests, adults: Math.max(1, guests.adults - 1)})} 
                        disabled={guests.adults <= 1}
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'white', width: '32px', height: '32px', borderRadius: '6px', cursor: guests.adults <= 1 ? 'not-allowed' : 'pointer', opacity: guests.adults <= 1 ? 0.3 : 1, border: 'none', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >−</button>
                      <span style={{ width: '20px', textAlign: 'center', fontWeight: 600 }}>{guests.adults}</span>
                      <button 
                        type="button" 
                        onClick={() => setGuests({...guests, adults: guests.adults + 1})}
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'white', width: '32px', height: '32px', borderRadius: '6px', cursor: 'pointer', border: 'none', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >+</button>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600, color: 'white' }}>Children</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Aged 2-11</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <button 
                        type="button" 
                        onClick={() => setGuests({...guests, children: Math.max(0, guests.children - 1)})} 
                        disabled={guests.children <= 0}
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'white', width: '32px', height: '32px', borderRadius: '6px', cursor: guests.children <= 0 ? 'not-allowed' : 'pointer', opacity: guests.children <= 0 ? 0.3 : 1, border: 'none', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >−</button>
                      <span style={{ width: '20px', textAlign: 'center', fontWeight: 600 }}>{guests.children}</span>
                      <button 
                        type="button" 
                        onClick={() => setGuests({...guests, children: guests.children + 1})}
                        style={{ background: 'rgba(255,255,255,0.1)', color: 'white', width: '32px', height: '32px', borderRadius: '6px', cursor: 'pointer', border: 'none', fontSize: '1.2rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      >+</button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '0.5rem' }}>
                    <button type="button" onClick={() => setShowGuestDropdown(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', padding: '8px 16px' }}>Cancel</button>
                    <button type="button" onClick={() => setShowGuestDropdown(false)} style={{ background: 'transparent', border: 'none', color: 'var(--accent-gold)', fontWeight: 600, cursor: 'pointer', padding: '8px 16px' }}>Done</button>
                  </div>
                </div>
              )}
            </div>

            {/* Search Button */}
            <div>
              <button type="submit" className="gold-button" style={{ width: '100%', height: '56px', fontSize: '1.1rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                {loading ? 'Searching...' : 'Find Stay'}
              </button>
            </div>
          </form>
        </div>

        {/* Error Message */}
        {error && (
          <div className="animate-fade-in-up" style={{ textAlign: 'center', marginTop: '40px', color: '#ff4b4b', background: 'rgba(255,0,0,0.1)', padding: '16px', borderRadius: '8px' }}>
            {error}
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div style={{ textAlign: 'center', marginTop: '80px' }}>
            <div style={{
              display: 'inline-block',
              width: '40px',
              height: '40px',
              border: '3px solid rgba(212, 175, 55, 0.3)',
              borderTop: '3px solid var(--accent-gold)',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        )}

        {/* Results Grid */}
        {hotels.length > 0 && (
          <div className="animate-fade-in-up delay-200" style={{ marginTop: '80px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '40px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '20px', flexWrap: 'wrap', gap: '20px' }}>
              <h2 style={{ fontSize: '2.5rem', margin: 0 }}>
                Curated Selection
              </h2>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '32px', flexWrap: 'wrap' }}>
                {/* Budget Slider */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    Max Budget: <span style={{ color: 'var(--accent-gold)', fontWeight: 'bold' }}>₹{maxBudget.toLocaleString()}</span>
                  </label>
                  <input 
                    type="range" 
                    min={0} 
                    max={absoluteMaxBudget} 
                    step={1000}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(Number(e.target.value))}
                    style={{ cursor: 'pointer', accentColor: 'var(--accent-gold)' }}
                  />
                </div>

                {/* Sort Dropdown */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    Sort By
                  </label>
                  <select 
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.2)',
                      color: 'white',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      outline: 'none',
                      cursor: 'pointer',
                      fontSize: '0.95rem'
                    }}
                  >
                    <option value="default" style={{ background: '#111' }}>➖ Recommended</option>
                    <option value="cheapest" style={{ background: '#111' }}>💸 Cheapest</option>
                    <option value="value" style={{ background: '#111' }}>🌟 Value for Money</option>
                  </select>
                </div>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '32px' }}>
              {sortedAndFilteredHotels.map((hotel, idx) => (
                <div key={idx} className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: 'transform 0.4s ease', cursor: 'pointer', border: hotel.isSmartAIPick ? '2px solid var(--accent-gold)' : undefined, boxShadow: hotel.isSmartAIPick ? '0 0 20px rgba(212, 175, 55, 0.4)' : undefined }}
                     onClick={() => fetchHotelDetails(hotel)}
                     onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-8px)'}
                     onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
                  
                  {/* Hotel Image */}
                  <div style={{ height: '240px', position: 'relative', overflow: 'hidden' }}>
                    {hotel.image ? (
                      <img src={hotel.image} alt={hotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.6s ease' }} 
                           onMouseOver={(e) => e.target.style.transform = 'scale(1.05)'}
                           onMouseOut={(e) => e.target.style.transform = 'scale(1)'}/>
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: '#222' }} />
                    )}
                    {/* Rating & Value Badges */}
                    <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', gap: '8px', flexDirection: 'column', alignItems: 'flex-end' }}>
                      {hotel.rating && (
                        <div style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)', padding: '6px 12px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 'bold' }}>
                          <span style={{ color: 'var(--accent-gold)' }}>★</span> {hotel.rating}
                        </div>
                      )}
                      {hotel.isBestValue && (
                        <div style={{ background: 'var(--accent-gold)', color: '#000', padding: '4px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px', boxShadow: '0 4px 12px rgba(212, 175, 55, 0.4)' }}>
                          Best Value
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Hotel Content */}
                  <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>{hotel.name}</h3>
                    {hotel.isSmartAIPick && hotel.aiReasoning && (
                      <div style={{ background: 'rgba(212, 175, 55, 0.1)', border: '1px solid rgba(212, 175, 55, 0.4)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>
                        <div style={{ color: 'var(--accent-gold)', fontWeight: 'bold', marginBottom: '4px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>✨ Smart AI Pick</div>
                        <div style={{ fontSize: '0.9rem', color: '#fff', fontStyle: 'italic', lineHeight: 1.5 }}>"{hotel.aiReasoning}"</div>
                      </div>
                    )}
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '20px', flex: 1 }}>
                      {hotel.description}
                    </p>

                    {/* Amenities */}
                    {hotel.amenities && hotel.amenities.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                        {hotel.amenities.map((amenity, i) => (
                          <span key={i} style={{ fontSize: '0.8rem', padding: '4px 10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', color: '#ccc' }}>
                            {amenity}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Footer */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Total Price</div>
                        <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-gold)' }}>{hotel.price}</div>
                      </div>
                      <a 
                        href={hotel.bookingLink !== '#' ? hotel.bookingLink : undefined} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="gold-button"
                        style={{ textDecoration: 'none', padding: '10px 20px', fontSize: '0.95rem', borderRadius: '6px' }}
                      >
                        Reserve
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Interactive Hotel Details Modal */}
      {selectedHotel && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
          zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'center',
          padding: '20px'
        }}>
          <div className="glass-panel animate-fade-in-up" style={{
            width: '100%', maxWidth: '900px', maxHeight: '90vh',
            display: 'flex', flexDirection: 'column',
            overflow: 'hidden', position: 'relative'
          }}>
            {/* Close Button */}
            <button 
              onClick={() => setSelectedHotel(null)}
              style={{
                position: 'absolute', top: '20px', right: '20px', zIndex: 10,
                background: 'rgba(0,0,0,0.5)', border: 'none', color: 'white',
                width: '40px', height: '40px', borderRadius: '50%',
                fontSize: '1.5rem', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center'
              }}
            >
              ×
            </button>

            {loadingDetails ? (
               <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
                 <div style={{ width: '50px', height: '50px', border: '3px solid rgba(212, 175, 55, 0.3)', borderTop: '3px solid var(--accent-gold)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                 <p style={{ marginTop: '20px', color: 'var(--accent-gold)', letterSpacing: '1px' }}>Curating Details...</p>
               </div>
            ) : hotelDetails ? (
              <div style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                {/* Header Image Gallery */}
                <div style={{ height: '350px', display: 'flex', gap: '4px', overflowX: 'auto', background: '#000' }}>
                  {hotelDetails.images.map((img, i) => (
                    <img key={i} src={img} style={{ height: '100%', minWidth: '300px', objectFit: 'cover' }} alt="Hotel" />
                  ))}
                </div>
                
                <div style={{ padding: '30px' }}>
                  <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>{selectedHotel.name}</h2>
                  <div style={{ display: 'flex', gap: '15px', color: 'var(--text-secondary)', marginBottom: '30px', flexWrap: 'wrap' }}>
                    {hotelDetails.overallRating && <span>★ {hotelDetails.overallRating} ({hotelDetails.reviewsCount} reviews)</span>}
                    {hotelDetails.locationRating && <span>📍 Location: {hotelDetails.locationRating}</span>}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '40px' }}>
                    {/* Amenities */}
                    <div>
                      <h3 style={{ fontSize: '1.2rem', marginBottom: '20px', color: 'var(--accent-gold)' }}>Top Amenities</h3>
                      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        {Array.isArray(hotelDetails.amenities) && hotelDetails.amenities.map((am, i) => (
                          <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.95rem' }}>
                            <span style={{ color: 'var(--accent-gold)' }}>✓</span> {am}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Booking Options */}
                    <div>
                      <h3 style={{ fontSize: '1.2rem', marginBottom: '20px', color: 'var(--accent-gold)' }}>Booking Options</h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {hotelDetails.prices.length > 0 ? hotelDetails.prices.map((price, i) => (
                          <a key={i} href={price.link} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', color: 'inherit' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '12px', transition: 'background 0.2s' }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                {price.logo && <img src={price.logo} alt={price.source} style={{ width: '24px', height: '24px', objectFit: 'contain' }} />}
                                <div>
                                  <div style={{ fontWeight: 'bold' }}>{price.source}</div>
                                  {price.freeCancellation && <div style={{ fontSize: '0.75rem', color: '#4ade80' }}>{price.freeCancellation}</div>}
                                </div>
                              </div>
                              <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: 'var(--accent-gold)' }}>
                                {price.totalRate}
                              </div>
                            </div>
                          </a>
                        )) : <div style={{ color: 'var(--text-secondary)' }}>No pricing available.</div>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center' }}>Failed to load details.</div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
