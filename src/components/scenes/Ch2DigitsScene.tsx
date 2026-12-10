import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson2RepeatingDigits } from '../lessons/Lesson2RepeatingDigits';

const Ch2DigitsScene: React.FC<SceneComponentProps> = ({
  experiment,
  experimentActions,
  markCompleted,
}) => {
  return (
    <Lesson2RepeatingDigits
      seed={experiment.seed}
      patternLength={experiment.probConfig.patternLength}
      sequenceLength={experiment.probConfig.sequenceLength}
      simulations={experiment.probConfig.simulations}
      runNumber={experiment.probConfig.runNumber}
      onChangeConfig={experimentActions.setProbConfig}
      onCompleteStep={markCompleted}
    />
  );
};

export default Ch2DigitsScene;
