
export const ENV = {
  title: "THE LITTLE STAR",
  duration: 30,
  fps: 30,

  colors: {
    sky: 0xdcd3c5,
    ground: 0xa8c48e,,
  },


    shots: [
    {
        start: 0, end: 5,
        name: "MAGICAL FOREST",
        pos: [0, 6, 18],
        look: [0, 1.5, 0]
    },
    {
        start: 5, end: 10,
        name: "THE LITTLE FOX",
        pos: [-1.5, 3, 10],
        look: [-1.5, 1.3, 0]
    },
    {
        start: 10, end: 15,
        name: "THE FALLEN STAR",
        pos: [2, 3, 9],
        look: [1.5, 1, 0]
    },
    {
        start: 15, end: 20,
        name: "A NEW FRIEND",
        pos: [2, 3.5, 10],
        look: [1.5, 1.5, 0]
    },
    {
        start: 20, end: 25,
        name: "THE BIG JUMP",
        pos: [0, 4.5, 11],
        look: [0, 1.5, -0.5]
    },
    {
        start: 25, end: 30,
        name: "BACK TO THE SKY",
        pos: [0, 7, 18],
        look: [0, 2.5, -2]
    }
    ],


  beats: [
    [0, 5, "Deep inside a magical forest, a little fox explored."],
    [5, 10, "Suddenly, something shiny caught the fox's eyes!"],
    [10, 15, "A tiny fallen star was lying beneath a tree."],
    [15, 20, "A little firefly appeared. It wanted to help!"],
    [20, 25, "Together, they lifted the star towards the sky."],
    [25, 30, "The star returned home. And the forest glowed again!"]
  ]
};
