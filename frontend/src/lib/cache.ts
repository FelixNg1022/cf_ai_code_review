// Simple in-memory cache for code reviews
// In a production app, you might want to use IndexedDB or a more robust solution

interface CacheEntry {
  hash: string;
  review: any;
  timestamp: number;
}

const CACHE_TTL = 60 * 60 * 1000; // 1 hour
const MAX_CACHE_SIZE = 50;

class ReviewCache {
  private cache: Map<string, CacheEntry> = new Map();

  private hashCode(code: string, language: string): string {
    // Simple hash function - in production, use a proper hash like SHA-256
    let hash = 0;
    const str = `${code}:${language}`;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36);
  }

  get(code: string, language: string): any | null {
    const hash = this.hashCode(code, language);
    const entry = this.cache.get(hash);

    if (!entry) {
      return null;
    }

    // Check if expired
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      this.cache.delete(hash);
      return null;
    }

    return entry.review;
  }

  set(code: string, language: string, review: any): void {
    const hash = this.hashCode(code, language);

    // Evict oldest entries if cache is full
    if (this.cache.size >= MAX_CACHE_SIZE) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(hash, {
      hash,
      review,
      timestamp: Date.now(),
    });
  }

  clear(): void {
    this.cache.clear();
  }
}

export const reviewCache = new ReviewCache();
