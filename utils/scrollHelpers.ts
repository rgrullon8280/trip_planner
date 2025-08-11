export function createScrollHelpers(setExpandedStops: any) {
  const scrollToStopInPanel = (stopId: string) => {
    setTimeout(() => {
      const stopElement = document.querySelector(`[data-stop-id="${stopId}"]`);
      if (stopElement) {
        stopElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center',
          inline: 'nearest'
        });
      }
    }, 100);
  };

  const scrollToActivityInPanel = (activityId: string, stopId: string) => {
    // First ensure the stop is expanded
    setExpandedStops((prev: Set<string>) => {
      const newSet = new Set(prev);
      newSet.add(stopId);
      return newSet;
    });

    setTimeout(() => {
      const activityElement = document.querySelector(`[data-activity-id="${activityId}"]`);
      if (activityElement) {
        activityElement.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center',
          inline: 'nearest'
        });
      }
    }, 200); // Longer delay to allow expansion animation
  };

  return {
    scrollToStopInPanel,
    scrollToActivityInPanel
  };
}