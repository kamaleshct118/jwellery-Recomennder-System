import Navbar from "@/components/Navbar";

const AboutPage = () => {
    return (
        <div className="min-h-screen bg-background text-foreground">
            <Navbar />
            <div className="max-w-4xl mx-auto px-6 pt-32 pb-20">
                <h1 className="text-5xl font-display text-gold mb-8">About Aurum</h1>

                <div className="space-y-8 text-lg font-body text-muted-foreground leading-relaxed">
                    <p>
                        Aurum is more than just a jewellery brand; it is a celebration of timeless elegance and modern innovation.
                        For over two decades, we have been at the forefront of the fine jewellery industry, crafting pieces that are not only beautiful but also tell a story.
                    </p>

                    <p>
                        Our journey began with a simple vision: to create jewellery that transcends trends and becomes a cherished part of your legacy.
                        Each piece in our collection is a testament to the skill and dedication of our master artisans, who pour their heart and soul into every detail.
                    </p>

                    <div className="border-l-2 border-gold/30 pl-6 py-2 my-10">
                        <p className="text-2xl font-display text-ivory italic">
                            "True luxury lies in the details. It is the silent language of craftsmanship that speaks to the soul."
                        </p>
                    </div>

                    <h2 className="text-3xl font-display text-gold mt-12 mb-4">Our Heritage</h2>
                    <p>
                        Rooted in tradition yet embracing the future, Aurum combines age-old techniques with contemporary aesthetics.
                        We source only the finest ethical gemstones and precious metals, ensuring that every creation is as responsible as it is radiant.
                    </p>

                    <h2 className="text-3xl font-display text-gold mt-12 mb-4">The Aurum Experience</h2>
                    <p>
                        We believe that choosing jewellery should be an intimate and personal experience.
                        Whether you are marking a milestone, expressing love, or simply indulging in beauty, we are here to guide you.
                        Our AI-powered discovery platform is the latest step in our commitment to personalized service, helping you find the perfect piece that resonates with your unique style.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AboutPage;
