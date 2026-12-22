import { useState } from "react";
import Navbar from "@/components/Navbar";

const ContactPage = () => {
    const [formData, setFormData] = useState({ name: "", email: "", message: "" });
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        // Logic to send contact message would go here
        setTimeout(() => setSubmitted(false), 3000);
        setFormData({ name: "", email: "", message: "" });
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    return (
        <div className="min-h-screen bg-background text-foreground">
            <Navbar />
            <div className="max-w-4xl mx-auto px-6 pt-32 pb-20">
                <h1 className="text-5xl font-display text-gold mb-12">Contact Us</h1>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                    <div className="space-y-8">
                        <h2 className="text-2xl font-display text-ivory mb-6">Our Leadership</h2>

                        <div className="bg-card/50 p-6 rounded-2xl border border-border/30">
                            <h3 className="text-xl font-display text-gold tracking-wide mb-1">KAMALESH</h3>
                            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-4">Owner & Visionary</p>
                            <p className="text-sm text-ivory/80 leading-relaxed mb-4 font-body">
                                5 Trillion Worth Properties.<br />
                                20 Years of Gold Business Excellence.
                            </p>
                            <p className="text-gold font-mono text-sm">Ph: +91 98765 43210</p>
                        </div>

                        <div className="space-y-6">
                            <p className="text-sm text-ivory/60 font-body uppercase tracking-wider">Accompanied & Supported By</p>

                            <div className="bg-card/30 p-5 rounded-xl border border-border/20">
                                <h3 className="text-lg font-display text-gold mb-1">KRISHNAPRASTH</h3>
                                <p className="text-sm text-ivory/80 mb-2 font-body">Combined Worth &gt; 7 Trillion</p>
                                <p className="text-gold/80 font-mono text-xs">Ph: +91 91234 56789</p>
                            </div>

                            <div className="bg-card/30 p-5 rounded-xl border border-border/20">
                                <h3 className="text-lg font-display text-gold mb-1">PRAVEEN</h3>
                                <p className="text-sm text-ivory/80 mb-2 font-body">Combined Worth &gt; 7 Trillion</p>
                                <p className="text-gold/80 font-mono text-xs">Ph: +91 99887 76655</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-card/20 p-8 rounded-3xl border border-gold/10 backdrop-blur-sm">
                        <h2 className="text-2xl font-display text-ivory mb-6">Get in Touch</h2>
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div>
                                <label htmlFor="name" className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    id="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-background/50 border border-border/40 rounded-lg p-3 text-ivory focus:outline-none focus:border-gold/50 transition-colors"
                                    placeholder="Your Name"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Email</label>
                                <input
                                    type="email"
                                    name="email"
                                    id="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-background/50 border border-border/40 rounded-lg p-3 text-ivory focus:outline-none focus:border-gold/50 transition-colors"
                                    placeholder="Your Email"
                                />
                            </div>

                            <div>
                                <label htmlFor="message" className="block text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">Message</label>
                                <textarea
                                    name="message"
                                    id="message"
                                    rows={4}
                                    value={formData.message}
                                    onChange={handleChange}
                                    required
                                    className="w-full bg-background/50 border border-border/40 rounded-lg p-3 text-ivory focus:outline-none focus:border-gold/50 transition-colors resize-none"
                                    placeholder="How can we help you?"
                                />
                            </div>

                            <button
                                type="submit"
                                className="w-full py-3 rounded-lg font-medium text-primary-foreground transition-all hover:opacity-90 active:scale-[0.98]"
                                style={{ backgroundImage: "var(--gradient-gold)" }}
                            >
                                {submitted ? "Message Sent!" : "Send Message"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContactPage;
