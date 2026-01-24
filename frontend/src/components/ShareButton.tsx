import { useState } from 'react';
import { Share2, Check, Copy, Link } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { shareReview } from '@/lib/api';

interface ShareButtonProps {
  reviewId: string;
  sessionId: string;
  onShare?: (shareUrl: string) => void;
}

export function ShareButton({ reviewId, sessionId, onShare }: ShareButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    if (shareUrl) {
      // Already shared, just copy
      await copyToClipboard();
      return;
    }

    setIsLoading(true);
    try {
      const result = await shareReview(reviewId, sessionId);
      const fullUrl = `${window.location.origin}/#/share/${result.shortId}`;
      setShareUrl(fullUrl);
      await copyToClipboard(fullUrl);
      onShare?.(fullUrl);
    } catch (error) {
      console.error('Failed to create share link:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (url?: string) => {
    const urlToCopy = url || shareUrl;
    if (!urlToCopy) return;

    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleShare}
      disabled={isLoading}
      className="gap-2"
    >
      {isLoading ? (
        <>
          <Link className="h-4 w-4 animate-spin" />
          Creating link...
        </>
      ) : copied ? (
        <>
          <Check className="h-4 w-4 text-green-500" />
          Copied!
        </>
      ) : shareUrl ? (
        <>
          <Copy className="h-4 w-4" />
          Copy Link
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Share
        </>
      )}
    </Button>
  );
}
