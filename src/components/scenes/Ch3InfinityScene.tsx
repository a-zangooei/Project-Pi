import React from 'react';
import type { SceneComponentProps } from '../../experience/types';
import { Lesson3WhatInfinityChanges } from '../lessons/Lesson3WhatInfinityChanges';

const Ch3InfinityScene: React.FC<SceneComponentProps> = ({ markCompleted }) => {
  return <Lesson3WhatInfinityChanges onCompleteStep={markCompleted} />;
};

export default Ch3InfinityScene;
