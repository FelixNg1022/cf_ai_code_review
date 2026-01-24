import { useState, useEffect } from 'react';
import { Github, PlayCircle, GitPullRequest, User, GitBranch, Plus, Minus, FileCode, Lock, CheckCircle, Check, ChevronsUpDown, RefreshCw, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { useAuth } from '@/hooks/useAuth';
import { getUserOpenPRs } from '@/lib/api';
import type { GitHubPR, UserPullRequest } from '@/types';

interface GitHubPRInputProps {
  onSubmit: (prUrl: string) => void;
  isLoading: boolean;
  prInfo?: GitHubPR | null;
}

export function GitHubPRInput({ onSubmit, isLoading, prInfo }: GitHubPRInputProps) {
  const [prUrl, setPrUrl] = useState('');
  const [userPRs, setUserPRs] = useState<UserPullRequest[]>([]);
  const [loadingPRs, setLoadingPRs] = useState(false);
  const [open, setOpen] = useState(false);
  const [selectedPR, setSelectedPR] = useState<UserPullRequest | null>(null);
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });
  const { isAuthenticated, login } = useAuth();

  // Load user's open PRs when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadUserPRs();
    } else {
      setUserPRs([]);
      setSelectedPR(null);
    }
  }, [isAuthenticated]);

  // Clear selected PR when URL is manually changed
  useEffect(() => {
    if (selectedPR && prUrl !== selectedPR.html_url) {
      setSelectedPR(null);
    }
  }, [prUrl, selectedPR]);

  const loadUserPRs = async () => {
    setLoadingPRs(true);
    try {
      const response = await getUserOpenPRs(1, 20);
      setUserPRs(response.pulls);
    } catch (error) {
      console.error('Failed to load user PRs:', error);
    } finally {
      setLoadingPRs(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prUrl.trim()) {
      onSubmit(prUrl.trim());
    }
  };

  const handleSelectPR = (pr: UserPullRequest) => {
    setPrUrl(pr.html_url);
    setSelectedPR(pr);
    setOpen(false);
  };

  const isValidUrl = prUrl.includes('github.com') && prUrl.includes('/pull/');

  return (
    <TooltipProvider>
      <Card
        ref={ref}
        className={cn(
          "transition-all duration-700",
          isVisible ? "animate-slide-up opacity-100" : "opacity-0 translate-y-8"
        )}
      >
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="size-5" />
            GitHub PR Review
          </CardTitle>
          <CardDescription>
            Enter a GitHub Pull Request URL to review the changes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Auth-aware private repo indicator */}
            <div className="text-xs">
              {isAuthenticated ? (
                <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                  <CheckCircle className="size-3.5" />
                  <span>Private repository access enabled</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => login()}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Lock className="size-3.5" />
                  <span className="underline underline-offset-2">Sign in with GitHub to review private repositories</span>
                </button>
              )}
            </div>

            {/* PR selector for authenticated users */}
            {isAuthenticated && (
              <div className="flex gap-2">
                <Popover open={open} onOpenChange={setOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={open}
                      className="flex-1 justify-between"
                      disabled={loadingPRs}
                    >
                      <span className="flex items-center gap-2 min-w-0 truncate">
                        {loadingPRs ? (
                          <>
                            <Loader2 className="size-4 shrink-0 animate-spin" />
                            <span>Loading your PRs...</span>
                          </>
                        ) : selectedPR ? (
                          <>
                            <GitPullRequest className="size-4 shrink-0 text-green-500" />
                            <span className="truncate">{selectedPR.title}</span>
                            {selectedPR.repository.private && (
                              <Lock className="size-3 shrink-0 text-muted-foreground" />
                            )}
                          </>
                        ) : (
                          <>
                            <GitPullRequest className="size-4 shrink-0" />
                            <span>Select from your open PRs</span>
                          </>
                        )}
                      </span>
                      <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                    <Command>
                      <CommandList>
                        <CommandEmpty>
                          <div className="py-6 text-center">
                            <GitPullRequest className="mx-auto size-8 opacity-50" />
                            <p className="mt-2 text-sm text-muted-foreground">No open pull requests found</p>
                            <p className="text-xs text-muted-foreground">Create a PR on GitHub to see it here</p>
                          </div>
                        </CommandEmpty>
                        <CommandGroup>
                          <ScrollArea className="h-[280px]">
                            {userPRs.map((pr) => (
                              <CommandItem
                                key={pr.id}
                                value={pr.html_url}
                                onSelect={() => handleSelectPR(pr)}
                                className="flex items-start gap-2 py-3"
                              >
                                <GitPullRequest className="mt-0.5 size-4 shrink-0 text-green-500" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-sm truncate">{pr.title}</span>
                                    {pr.repository.private && (
                                      <Lock className="size-3 shrink-0 text-muted-foreground" />
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground truncate">
                                    {pr.repository.full_name} #{pr.number}
                                  </div>
                                </div>
                                <Check
                                  className={cn(
                                    "size-4 shrink-0",
                                    selectedPR?.id === pr.id ? "opacity-100" : "opacity-0"
                                  )}
                                />
                              </CommandItem>
                            ))}
                          </ScrollArea>
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={loadUserPRs}
                      disabled={loadingPRs}
                    >
                      <RefreshCw className={cn("size-4", loadingPRs && "animate-spin")} />
                      <span className="sr-only">Refresh PR list</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Refresh PR list</p>
                  </TooltipContent>
                </Tooltip>
              </div>
            )}

            <div className="space-y-2">
              <Input
                value={prUrl}
                onChange={(e) => setPrUrl(e.target.value)}
                placeholder="https://github.com/owner/repo/pull/123"
                className="font-mono text-sm"
                disabled={isLoading}
              />
              {prUrl && !isValidUrl && (
                <p className="text-xs text-destructive">
                  Please enter a valid GitHub PR URL (e.g., https://github.com/owner/repo/pull/123)
                </p>
              )}
            </div>

            {prInfo && (
              <Card className="bg-secondary/30 animate-fade-in">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-3">
                    <GitPullRequest className="mt-0.5 size-5 text-green-500" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm truncate">{prInfo.title}</h4>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="size-3" />
                          {prInfo.author}
                        </span>
                        <span className="flex items-center gap-1">
                          <GitBranch className="size-3" />
                          {prInfo.headBranch} → {prInfo.baseBranch}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <Badge variant="outline" className="gap-1">
                          <FileCode className="size-3" />
                          {prInfo.changedFiles} files
                        </Badge>
                        <Badge variant="outline" className="gap-1 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800">
                          <Plus className="size-3" />
                          {prInfo.additions}
                        </Badge>
                        <Badge variant="outline" className="gap-1 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800">
                          <Minus className="size-3" />
                          {prInfo.deletions}
                        </Badge>
                        <Badge variant={prInfo.state === 'open' ? 'default' : 'secondary'}>
                          {prInfo.state}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button
              type="submit"
              disabled={isLoading || !prUrl.trim() || !isValidUrl}
              className="w-full gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Fetching & Reviewing PR...
                </>
              ) : (
                <>
                  <PlayCircle className="size-4" />
                  Review Pull Request
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
