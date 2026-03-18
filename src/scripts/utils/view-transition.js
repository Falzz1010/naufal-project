export async function transitionPage(updateCallback) {
  if (document.startViewTransition) {
    const transition = document.startViewTransition(updateCallback);
    await transition.updateCallbackDone;
    return transition;
  }
  return await updateCallback();
}

