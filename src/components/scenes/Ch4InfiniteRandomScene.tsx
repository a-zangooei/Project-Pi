import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson4InfiniteRandomDigits } from '../lessons/Lesson4InfiniteRandomDigits';

const Ch4InfiniteRandomScene: React.FC<SceneComponentProps> = ({
  experiment,
  experimentActions,
  markCompleted,
}) => {
  return (
    <Lesson4InfiniteRandomDigits
      seed={experiment.seed}
      resetNonce={experiment.resetNonce}
      onTestInPiSearch={experimentActions.investigatePatternInPi}
      onCompleteStep={markCompleted}
    />
  );
};

export default Ch4InfiniteRandomScene;
