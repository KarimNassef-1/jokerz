export default function ChristmasAmbience() {
  return (
    <>
      <div className="snow" aria-hidden="true">
        {Array.from({ length: 96 }, (_, index) => {
          const size = 2 + ((index * 7) % 7);
          return (
            <span
              key={index}
              style={{
                left: `${(index * 37) % 100}%`,
                width: `${size}px`,
                height: `${size}px`,
                animationDelay: `${-((index * 13) % 150) / 10}s`,
                animationDuration: `${8 + ((index * 11) % 90) / 10}s`,
                opacity: 0.3 + ((index * 17) % 60) / 100,
                "--drift": `${((index * 19) % 120) - 60}px`,
              }}
            />
          );
        })}
      </div>
      <div className="lights" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => (
          <i
            key={index}
            style={{
              left: `${(index / 23) * 100}%`,
              animationDelay: `${-((index * 7) % 20) / 10}s`,
            }}
          />
        ))}
      </div>
      <div className="hanging-ornaments" aria-hidden="true">
        <span />
        <span />
      </div>
    </>
  );
}
