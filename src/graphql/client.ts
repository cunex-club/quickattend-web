import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  HttpLink,
} from "@apollo/client";
import { ServerError } from "@apollo/client/errors";
import { ErrorLink } from "@apollo/client/link/error";
import { logout } from "@services/auth.actions";

const httpLink = new HttpLink({
  uri: "/web-api/graphql",
});

const authErrorLink = new ErrorLink(({ error }) => {
  if (ServerError.is(error) && error.statusCode === 401) {
    logout().catch(() => window.location.assign("/login"));
  }
});

export const apolloClient = new ApolloClient({
  link: ApolloLink.from([authErrorLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: "cache-and-network",
    },
    query: {
      fetchPolicy: "cache-first",
    },
  },
});
