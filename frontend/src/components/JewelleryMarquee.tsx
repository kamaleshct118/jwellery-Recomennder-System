import { jewelleryItems } from "@/data/mockJewellery";
import { motion } from "framer-motion";

const JewelleryMarquee = () => {
  // Double the items for seamless loop
  const items = [...jewelleryItems, ...jewelleryItems];

  return (
    <section className="py-20 overflow-hidden relative">
      {/* Section header */}
      <motion.div
        className="text-center mb-12 px-6"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <p className="text-xs tracking-[0.3em] uppercase text-gold-light mb-3 font-body">Curated Collection</p>
        <h2 className="font-display text-3xl md:text-5xl font-light text-ivory">
          Pieces of <span className="gold-text italic font-medium">Distinction</span>
        </h2>
      </motion.div>

      {/* Gradient masks */}
      <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

      {/* Marquee track */}
      <div className="marquee-track">
        {items.map((item, i) => (
          <div
            key={`${item.id}-${i}`}
            className="flex-shrink-0 w-72 mx-3 group cursor-pointer"
          >
            <div className="luxury-card">
              <div className="relative aspect-square overflow-hidden">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-500 ease-out">
                  <p className="text-sm text-gold font-body">{item.category}</p>
                  <p className="text-ivory font-display text-lg">{item.name}</p>
                  <p className="text-muted-foreground text-sm font-body mt-1">{item.price}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default JewelleryMarquee;
