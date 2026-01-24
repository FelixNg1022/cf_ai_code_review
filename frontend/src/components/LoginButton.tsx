import { Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';

interface LoginButtonProps {
  sessionId?: string | null;
}

export function LoginButton({ sessionId }: LoginButtonProps) {
  const { login, isLoading } = useAuth();

  const handleClick = () => {
    login(sessionId || undefined);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={isLoading}
      className="gap-2"
    >
      <Github className="h-4 w-4" />
      Sign in with GitHub
    </Button>
  );
}
