# Young adult migration in the United States 

Hannah Barton

## Goal

My goal is still an interactive map that shows the probability of being from a commuting zone given the commuting zone you live in, and vice versa, along with a network graph showing the interconnectedness of commuting zones. However, I am thinking about the purpose of having the network graph along with the map, or having different graphs on the side to give more detail about the selected commuting zone, and then have the network graph below as a more exploratory tool. 

## Data Challenges

No data challenges, I was able to use DuckDB-WASM to query the parquet version of my data and it loads relatively fast.

## Walk Through

The top of the page gives a description of the data used, and then asks to guess the users home commuting zone or where the user lives now. Once you select one, you select the state and commuting zone, and optionally your race and parental income percentile. When you click submit, the choropleth shades each CZ by the probability that someone from the selected CZ is from any other CZ. The network graph does the same, but only with the top 10 highest probability CZs. 

The tooltip on the map lists the CZ and state, as well as the probability and the amount of people who have that CZ-CZ connection. 

## Questions

1. I'm not sure about having the network graph, although I think it looks cool and shows the data in a different way. I'm worried it's too confusing to have in the initial part. 


