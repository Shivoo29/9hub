import Link from 'next/link';
import BrutalButton from '@/components/ui/BrutalButton';
import BrutalCard from '@/components/ui/BrutalCard';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-brutal-white">
      {/* Hero Section */}
      <section className="border-b-brutal-lg border-brutal-black bg-brutal-yellow">
        <div className="container mx-auto px-4 py-20">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-6xl font-black mb-6 font-space-grotesk">
              MINEHUB
            </h1>
            <p className="text-2xl mb-8 font-bold">
              DEMOCRATIZING CRYPTOCURRENCY MINING THROUGH COMMUNITY-DRIVEN RESOURCE POOLING
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link href="/auth/signup">
                <BrutalButton variant="primary" size="lg">
                  START MINING
                </BrutalButton>
              </Link>
              <Link href="/communities">
                <BrutalButton variant="secondary" size="lg">
                  BROWSE COMMUNITIES
                </BrutalButton>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-4xl font-black mb-12 text-center font-space-grotesk">
          WHY MINEHUB?
        </h2>

        <div className="grid md:grid-cols-3 gap-8">
          <BrutalCard>
            <div className="mb-4">
              <div className="w-16 h-16 bg-brutal-green border-brutal border-brutal-black flex items-center justify-center">
                <span className="text-3xl">⚡</span>
              </div>
            </div>
            <h3 className="text-2xl font-black mb-4">POOL RESOURCES</h3>
            <p className="text-base">
              Combine computational power with others to mine cryptocurrencies collectively. No expensive hardware required.
            </p>
          </BrutalCard>

          <BrutalCard>
            <div className="mb-4">
              <div className="w-16 h-16 bg-brutal-blue border-brutal border-brutal-black flex items-center justify-center">
                <span className="text-3xl">💰</span>
              </div>
            </div>
            <h3 className="text-2xl font-black mb-4">PAY ON SUCCESS</h3>
            <p className="text-base">
              Only pay commission when you successfully mine crypto. Fair, transparent pricing with no hidden fees.
            </p>
          </BrutalCard>

          <BrutalCard>
            <div className="mb-4">
              <div className="w-16 h-16 bg-brutal-yellow border-brutal border-brutal-black flex items-center justify-center">
                <span className="text-3xl">🖥️</span>
              </div>
            </div>
            <h3 className="text-2xl font-black mb-4">EARN PASSIVE INCOME</h3>
            <p className="text-base">
              Lend your idle computing resources and earn money while your PC sits unused. Safe and secure.
            </p>
          </BrutalCard>
        </div>
      </section>

      {/* Stats Section */}
      <section className="border-y-brutal-lg border-brutal-black bg-brutal-black text-brutal-white py-20">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-5xl font-black mb-2 font-ibm-plex-mono">1000+</div>
              <div className="text-lg font-bold uppercase">Active Users</div>
            </div>
            <div>
              <div className="text-5xl font-black mb-2 font-ibm-plex-mono">50+</div>
              <div className="text-lg font-bold uppercase">Communities</div>
            </div>
            <div>
              <div className="text-5xl font-black mb-2 font-ibm-plex-mono">100TH/s</div>
              <div className="text-lg font-bold uppercase">Total Hashrate</div>
            </div>
            <div>
              <div className="text-5xl font-black mb-2 font-ibm-plex-mono">$50K+</div>
              <div className="text-lg font-bold uppercase">Earned</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-4xl font-black mb-6 font-space-grotesk">
          READY TO START MINING?
        </h2>
        <p className="text-xl mb-8 max-w-2xl mx-auto">
          Join thousands of miners pooling resources to earn cryptocurrency together.
        </p>
        <Link href="/auth/signup">
          <BrutalButton variant="primary" size="lg">
            CREATE ACCOUNT
          </BrutalButton>
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t-brutal-lg border-brutal-black bg-brutal-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="font-bold">
            © 2025 MINEHUB. ALL RIGHTS RESERVED.
          </p>
        </div>
      </footer>
    </main>
  );
}
