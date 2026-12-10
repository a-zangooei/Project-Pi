import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson5InvestigatePi } from '../lessons/Lesson5InvestigatePi';

const Ch5PiScene: React.FC<SceneComponentProps> = ({
  experiment,
  experimentActions,
  markCompleted,
}) => {
  return (
    <Lesson5InvestigatePi
      seed={experiment.seed}
      query={experiment.piSearchQuery}
      resetNonce={experiment.resetNonce}
      onChangeQuery={experimentActions.setPiSearchQuery}
      onCompleteStep={markCompleted}
    />
  );
};

export default Ch5PiScene;
