module.exports = ({config}) => process.env.PAGES_BUILD
  ? {...config, experiments: {baseUrl:'/memory-training-game'}}
  : config
