export const waitForElement = <T extends Element>(
  selector: string,
  options: {
    maxRetry?: number;
    retryInterval?: number;
  } = {
    maxRetry: -1,
    retryInterval: 100,
  },
): Promise<T> => {
  const element = document.querySelector<T>(selector);
  if (element) return Promise.resolve(element);

  return new Promise<T>((resolve) => {
    let retryCount = 0;
    const maxRetry = options.maxRetry ?? -1;
    const retryInterval = options.retryInterval ?? 100;
    let retryTimeout: ReturnType<typeof setTimeout> | undefined;
    let maxRetryTimeout: ReturnType<typeof setTimeout> | undefined;

    const observer = new MutationObserver(() => {
      if (retryTimeout) return;

      retryTimeout = setTimeout(() => {
        retryTimeout = undefined;
        retryCount++;

        const element = document.querySelector<T>(selector);
        if (element) {
          observer.disconnect();
          if (maxRetryTimeout) clearTimeout(maxRetryTimeout);
          resolve(element);
        } else if (maxRetry > 0 && retryCount >= maxRetry) {
          observer.disconnect();
          if (maxRetryTimeout) clearTimeout(maxRetryTimeout);
        }
      }, retryInterval);
    });

    observer.observe(document, { childList: true, subtree: true });

    if (maxRetry > 0) {
      maxRetryTimeout = setTimeout(
        () => {
          observer.disconnect();
          if (retryTimeout) clearTimeout(retryTimeout);
        },
        (maxRetry + 1) * retryInterval,
      );
    }
  });
};
