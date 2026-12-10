import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson1RareEventsCoin } from '../lessons/Lesson1RareEventsCoin';

const Ch1CoinScene: React.FC<SceneComponentProps> = ({
  experiment,
  markCompleted,
}) => {
  return (
    <Lesson1RareEventsCoin
      seed={experiment.seed}
      onCompleteStep={markCompleted}
    />
  );
};

export default Ch1CoinScene;
